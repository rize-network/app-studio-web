import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

test('rejects interrupted, incompatible, cyclic and malformed manifests before writing', async (t) => {
  const web = item('web');
  web.meta.appStudio.platforms = ['web'];
  const entries = {
    web,
    one: item('one', { registryDependencies: ['shared', 'missing'] }),
    shared: item('shared'),
    cycle: item('cycle', { registryDependencies: ['cycle'] }),
    invalid: item('invalid'),
  };
  entries.invalid.files.unshift({ path: '../escape.tsx', content: '' });
  const { directory, run } = await fixture(t, entries);
  await assert.rejects(run('one'), /Interrupted download/);
  await assert.rejects(
    run('web', { platform: 'android' }),
    /does not support android/
  );
  await assert.rejects(run('web', { engine: '0.8.0' }), /requires app-studio/);
  await assert.rejects(run('cycle'), /Circular/);
  await assert.rejects(run('invalid'), /Invalid registry file path/);
  await assert.rejects(
    readFile(join(directory, '.app-studio/registry-lock.json')),
    { code: 'ENOENT' }
  );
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
