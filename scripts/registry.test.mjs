import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import {
  mkdtemp,
  mkdir,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { test } from 'node:test';
import { createRegistry, loadManifest } from '../packages/cli/author.mjs';
import { runInstall } from '../packages/cli/install.mjs';

const registry = 'https://registry.example.com/r/';
const item = (name, extra = {}) => ({
  name,
  title: name,
  author: 'Maintainer',
  type: 'registry:ui',
  files: [{ path: `${name}.tsx`, content: `export const ${name} = true;\n` }],
  meta: {
    appStudio: {
      engine: '^0.9.5',
      version: '1.0.0',
      license: 'MIT',
      platforms: ['web', 'ios', 'android'],
      entry: `${name}.tsx`,
    },
  },
  ...extra,
});

async function fixture(t, entries) {
  const directory = await mkdtemp(join(tmpdir(), 'app-studio-registry-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(join(directory, 'package.json'), '{}');
  const reports = [];
  const load = async (url) => {
    const name = new URL(url).pathname.split('/').pop().replace('.json', '');
    if (!entries[name]) throw new Error('Interrupted download');
    return entries[name];
  };
  const run = (ref, overrides) =>
    runInstall({
      directory,
      registry,
      ref,
      engine: '0.9.5',
      report: (line) => reports.push(line),
      load,
      ...overrides,
    });
  return { directory, run, reports };
}

test('plans without writing, installs shared files once and compares edited copies', async (t) => {
  const entries = {
    one: item('one', { registryDependencies: ['shared'] }),
    two: item('two', { registryDependencies: ['shared'] }),
    shared: item('shared'),
  };
  const { directory, run, reports } = await fixture(t, entries);
  await run('one', { dryRun: true });
  const entry = reports.find((line) => line.startsWith('Entry: ')).slice(7);
  await assert.rejects(readFile(join(directory, entry)), { code: 'ENOENT' });
  await run('one');
  await run('two');
  const ledger = JSON.parse(
    await readFile(join(directory, '.app-studio/registry-lock.json'), 'utf8')
  );
  assert.equal(Object.keys(ledger.items).length, 3);
  await writeFile(join(directory, entry), '// local edits\n');
  await run('one', { mode: 'diff' });
  assert.match(reports.join('\n'), /--- local\n\/\/ local edits/);
  await assert.rejects(run('one'), /would be overwritten/);
  assert.equal(
    await readFile(join(directory, entry), 'utf8'),
    '// local edits\n'
  );
});

test('reports upstream removals across the installed dependency graph', async (t) => {
  const entries = {
    screen: item('screen', { registryDependencies: ['shared', 'retired'] }),
    shared: item('shared'),
    retired: item('retired'),
  };
  entries.shared.files.push({ path: 'orphan.tsx', content: 'export {};\n' });
  const { directory, run, reports } = await fixture(t, entries);
  await run('screen');
  const ledger = JSON.parse(
    await readFile(join(directory, '.app-studio/registry-lock.json'), 'utf8')
  );
  const address = (name) => new URL(name + '.json', registry).href;
  const orphan = Object.keys(ledger.items[address('shared')].files).find(
    (path) => path.endsWith('/orphan.tsx')
  );
  const retired = ledger.items[address('retired')].entry;
  await writeFile(join(directory, orphan), '// local edit\n');

  entries.shared.files.pop();
  entries.screen.registryDependencies = ['shared'];
  reports.length = 0;
  await run('screen', { mode: 'diff' });
  assert(reports.includes(`removed upstream: ${orphan}`));
  assert(reports.includes(`removed upstream: ${retired}`));
  assert.equal(
    await readFile(join(directory, orphan), 'utf8'),
    '// local edit\n'
  );
  assert.equal(
    await readFile(join(directory, retired), 'utf8'),
    entries.retired.files[0].content
  );

  delete ledger.items[address('screen')].registryDependencies;
  await writeFile(
    join(directory, '.app-studio/registry-lock.json'),
    JSON.stringify(ledger)
  );
  reports.length = 0;
  await run('screen', { mode: 'diff' });
  assert(reports.includes(`removed upstream: ${orphan}`));
});

test('reports missing and incompatible dependencies for the selected platform', async (t) => {
  const button = item('button', {
    dependencies: [
      '@example/styles@^2',
      'allowed-peer@^1',
      'installed-peer@^3',
    ],
  });
  button.meta.appStudio.dependencies = {
    web: ['allowed-peer@>=1.2'],
    ios: ['native-peer@^2'],
  };
  const { directory, run, reports } = await fixture(t, { button });
  for (const [name, version] of [
    ['allowed-peer', '1.3.0'],
    ['installed-peer', '2.0.0'],
  ]) {
    const folder = join(directory, 'node_modules', name);
    await mkdir(folder, { recursive: true });
    await writeFile(
      join(folder, 'package.json'),
      JSON.stringify({ name, version, exports: './index.js' })
    );
  }
  await run('button', { platform: 'web', dryRun: true });
  const preflight = reports.join('\n');
  assert.match(
    preflight,
    /Dependency version not found in this project: @example\/styles\. Install "@example\/styles@\^2"\./
  );
  assert.match(
    preflight,
    /Incompatible dependency: installed-peer@2\.0\.0\. Install "installed-peer@\^3"/
  );
  assert.doesNotMatch(
    preflight,
    /Dependency version not found in this project: allowed-peer|Incompatible dependency: allowed-peer|native-peer/
  );
  await assert.rejects(
    readFile(join(directory, '.app-studio/registry-lock.json')),
    { code: 'ENOENT' }
  );
});

test('localizes imports from independent registries with identically named items', async (t) => {
  const first = 'https://first.example/r/badge.json';
  const second = 'https://second.example/r/badge.json';
  const consumer = item('consumer', { registryDependencies: [first, second] });
  consumer.meta.appStudio.registryImports = {
    '@first/ui/badge': first,
    '@second/ui/badge': second,
  };
  consumer.files[0].content = [
    "import { Badge as FirstBadge } from '@first/ui/badge';",
    "export type BadgeProps = import('@second/ui/badge').BadgeProps;",
    "export { Badge as SecondBadge } from '@second/ui/badge';",
    "declare module '@first/ui/badge' { interface BadgeRegistry { tone: string } }",
    "export const load = () => import('@first/ui/badge');",
    "export const description = '@first/ui/badge';",
    "// import { Badge } from '@second/ui/badge';",
    'export const Consumer = () => <FirstBadge />;',
  ].join('\n');
  const items = {
    [new URL('consumer.json', registry).href]: consumer,
    [first]: item('badge'),
    [second]: item('badge'),
  };
  const load = async (url) => items[url];
  const { directory, run, reports } = await fixture(t, {});
  await run('consumer', { load, platform: 'universal', dryRun: true });
  await assert.rejects(
    readFile(join(directory, '.app-studio/registry-lock.json')),
    {
      code: 'ENOENT',
    }
  );
  await run('consumer', { load, platform: 'universal' });
  const { items: installed } = JSON.parse(
    await readFile(join(directory, '.app-studio/registry-lock.json'), 'utf8')
  );
  const entry = installed[new URL('consumer.json', registry).href].entry;
  const source = await readFile(join(directory, entry), 'utf8');
  const relative = (address) =>
    posix
      .relative(posix.dirname(entry), installed[address].entry)
      .replace(/\.tsx$/, '');
  assert.notEqual(relative(first), relative(second));
  assert.equal(
    source,
    [
      `import { Badge as FirstBadge } from "${relative(first)}";`,
      `export type BadgeProps = import("${relative(second)}").BadgeProps;`,
      `export { Badge as SecondBadge } from "${relative(second)}";`,
      `declare module "${relative(
        first
      )}" { interface BadgeRegistry { tone: string } }`,
      `export const load = () => import("${relative(first)}");`,
      "export const description = '@first/ui/badge';",
      "// import { Badge } from '@second/ui/badge';",
      'export const Consumer = () => <FirstBadge />;',
    ].join('\n')
  );
  await run('consumer', { load, platform: 'universal', mode: 'diff' });
  assert.equal(reports.at(-1), 'No file changes.');
});

test('rejects interrupted, incompatible, cyclic and malformed manifests before writing', async (t) => {
  const web = item('web');
  web.meta.appStudio.platforms = ['web'];
  const entries = {
    web,
    one: item('one', { registryDependencies: ['shared', 'missing'] }),
    shared: item('shared'),
    cycle: item('cycle', { registryDependencies: ['cycle'] }),
    invalid: item('invalid'),
    'invalid-import': item('invalid-import'),
    typography: item('typography'),
  };
  entries.invalid.files.unshift({ path: '../escape.tsx', content: '' });
  entries['invalid-import'].meta.appStudio.registryImports = {
    '@other/ui/badge': 'https://other.example/r/badge.json',
  };
  entries.typography.meta.appStudio.engineByPlatform = { android: '>=0.10.0' };
  const { directory, run } = await fixture(t, entries);
  await assert.rejects(run('one'), /Interrupted download/);
  await assert.rejects(
    run('web', { platform: 'android' }),
    /does not support android/
  );
  await assert.rejects(run('web', { engine: '0.8.0' }), /requires app-studio/);
  await assert.rejects(run('cycle'), /Circular/);
  await assert.rejects(run('invalid'), /Invalid registry file path/);
  await assert.rejects(run('invalid-import'), /Invalid registry imports/);
  await assert.rejects(
    run('typography', { platform: 'universal' }),
    /requires app-studio >=0.10.0 on android/
  );
  await assert.rejects(
    readFile(join(directory, '.app-studio/registry-lock.json')),
    { code: 'ENOENT' }
  );
  await run('typography', { platform: 'ios' });
  await run('typography', { platform: 'android', engine: '0.10.0' });
});

test('rejects directory collisions in an install plan before writing', async (t) => {
  const entries = {
    screen: item('screen', { registryDependencies: ['styles', 'icon'] }),
    styles: item('styles'),
    icon: item('icon'),
  };
  const { directory, run } = await fixture(t, entries);
  entries.icon.files.push({
    path: 'styles.tsx/color.ts',
    content: 'export const color = "blue";\n',
  });
  await assert.rejects(
    run('screen', { dryRun: true }),
    /Path collision.*styles\.tsx/
  );
  await assert.rejects(run('screen'), /Path collision.*styles\.tsx/);

  entries.icon.files.at(-1).path = 'UI/icon.ts';
  entries.styles.files.push({
    path: 'ui/color.ts',
    content: 'export const color = "blue";\n',
  });
  await assert.rejects(run('screen'), /Path collision.*ui/i);
  assert.deepEqual(await readdir(directory), ['package.json']);

  entries.icon.files.at(-1).path = 'ui/icon.ts';
  await run('screen');
});

test('does not follow symlinks or leave files after a collision during install', async (t) => {
  const { directory, run } = await fixture(t, {
    one: item('one', { registryDependencies: ['shared'] }),
    shared: item('shared'),
  });
  await symlink('/tmp', join(directory, 'components'));
  await assert.rejects(run('one'), /Unsafe path/);
  await rm(join(directory, 'components'));
  await mkdir(join(directory, 'components'));
  const reports = [];
  await run('one', { dryRun: true, report: (line) => reports.push(line) });
  const collision = reports
    .find((line) => line.endsWith('/one.tsx') && line.startsWith('Add '))
    .slice(4);
  const stage = join(directory, collision);
  const namespace = stage.slice(0, stage.lastIndexOf('/'));
  await mkdir(namespace, { recursive: true });
  await assert.rejects(
    run('one', {
      report(line) {
        if (line === 'Add ' + collision) writeFileSync(stage, 'local');
      },
    }),
    { code: 'EEXIST' }
  );
  assert.equal(await readFile(stage, 'utf8'), 'local');
  await assert.rejects(readFile(join(namespace, 'shared.tsx')), {
    code: 'ENOENT',
  });
});

test('the author template builds without the official repository', async (t) => {
  const { directory } = await fixture(t, {});
  await createRegistry(join(directory, 'example'));
  const { items } = await loadManifest(
    join(directory, 'example/registry.json')
  );
  assert.match(items[0].files[0].content, /export function Status/);
});

test('author validation catches directory casing conflicts across items', async (t) => {
  const { directory } = await fixture(t, {});
  const first = item('first');
  const second = item('second');
  first.files[0].path = first.meta.appStudio.entry = 'UI/First.tsx';
  second.files[0].path = second.meta.appStudio.entry = 'ui/Second.tsx';
  const manifest = join(directory, 'registry.json');
  await writeFile(
    manifest,
    JSON.stringify({ name: 'example', items: [first, second] })
  );

  await assert.rejects(
    loadManifest(manifest),
    /Path collision.*ui\/Second\.tsx/
  );
});
