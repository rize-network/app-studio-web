import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtemp,
  cp,
  mkdir,
  readFile,
  readdir,
  realpath,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { build as viteBuild } from 'vite';
import { runInstall } from '../packages/cli/install.mjs';

const root = process.cwd();
const fixture = await realpath(
  await mkdtemp(join(tmpdir(), 'app-studio-consumer-'))
);
const modules = join(fixture, 'node_modules');
const run = (command, args, cwd = fixture) =>
  execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
  });
const testNative = process.argv.includes('--metro');

async function pack(source, name) {
  let archive = source;
  if (!source.endsWith('.tgz')) {
    const result = JSON.parse(
      run('npm', [
        'pack',
        '--ignore-scripts',
        '--json',
        '--cache',
        join(fixture, 'npm-cache'),
        '--pack-destination',
        fixture,
        source,
      ])
    );
    const pkg = Array.isArray(result) ? result[0] : result[name] ?? result;
    archive = join(fixture, pkg.filename);
  }
  const directory = join(modules, name);
  await mkdir(directory, { recursive: true });
  run('tar', ['-xzf', archive, '--strip-components=1', '-C', directory]);
  return directory;
}

async function packageSource(prefix, fallback) {
  const release = process.env.APP_STUDIO_PILOT_ARCHIVES;
  if (!release) return fallback;
  const matches = (await readdir(release)).filter(
    (name) => name.startsWith(prefix) && name.endsWith('.tgz')
  );
  assert.equal(
    matches.length,
    1,
    `Expected one ${prefix} archive in ${release}`
  );
  return resolve(release, matches[0]);
}

try {
  await mkdir(modules);
  const peers = [
    'react',
    'react-dom',
    'scheduler',
    'color-name',
    'formik',
    'zustand',
    'lucide-react',
    'lucide-react-native',
    'react-router-dom',
    'react-router',
    '@remix-run',
    '@types',
    'react-helmet-async',
    'react-native',
    'react-native-svg',
    'react-native-linear-gradient',
    'react-native-reanimated',
  ];
  await mkdir(join(modules, '@app-studio'));
  for (const peer of peers)
    await symlink(
      resolve(root, 'node_modules', peer),
      join(modules, peer),
      'dir'
    );
  const engineSource = await realpath('node_modules/app-studio');
  const engine = await pack(engineSource, 'app-studio');
  const engineManifest = JSON.parse(
    await readFile(join(engine, 'package.json'), 'utf8')
  );
  for (const dep of Object.keys(engineManifest.dependencies ?? {})) {
    const candidate = join(engineSource, 'node_modules', dep);
    const installed = await realpath(candidate).catch(() =>
      resolve(root, 'node_modules', dep)
    );
    await cp(installed, join(modules, dep), {
      recursive: true,
      dereference: true,
    });
  }
  const library = await pack(
    await packageSource('app-studio-components-', root),
    '@app-studio/components'
  );
  const cli = await pack(
    await packageSource('app-studio-cli-', resolve('packages/cli')),
    '@app-studio/cli'
  );
  await symlink(
    resolve(root, 'node_modules/semver'),
    join(modules, 'semver'),
    'dir'
  );
  assert.match(
    run(process.execPath, [join(cli, 'cli.mjs'), '--help']),
    /app-studio add/
  );

  await writeFile(
    join(fixture, 'package.json'),
    JSON.stringify({ private: true })
  );
  const packageInfo = JSON.parse(
    await readFile(join(library, 'package.json'), 'utf8')
  );
  const pilot = JSON.parse(await readFile('registry/pilot.json', 'utf8'));
  const entries = Object.entries(pilot).map(([key, { title }]) => [key, title]);
  const imports = entries
    .map(
      ([name, title]) =>
        `import { ${title} } from '@app-studio/components/${name}';`
    )
    .join('\n');
  const uses = entries.map(([, title]) => title).join(', ');
  for (const name of Object.keys(packageInfo.exports).filter(
    (key) => key !== './vite'
  )) {
    const key = packageInfo.name + name.slice(1);
    assert(
      run(process.execPath, [
        '--conditions=react-native',
        '-p',
        `require.resolve(${JSON.stringify(key)})`,
      ]).startsWith(library)
    );
  }

  const registry = 'https://fixture.example/registry/';
  for (const ref of Object.keys(pilot)) {
    const messages = [];
    await runInstall({
      directory: fixture,
      registry,
      ref,
      platform: 'universal',
      load: async (url) =>
        JSON.parse(
          await readFile(
            join(
              library,
              'dist/registry',
              new URL(url).pathname.split('/').pop()
            ),
            'utf8'
          )
        ),
      report: (line) => messages.push(line),
    });
    await writeFile(
      join(fixture, `source-${ref}.ts`),
      `export * from './${messages[0].slice(7, -3)}';\n`
    );
  }

  const sourceImports = entries
    .map(
      ([name, title]) =>
        `import { ${title} as Source${title} } from './source-${name}';`
    )
    .join('\n');
  const sourceUses = entries.map(([, title]) => 'Source' + title).join(', ');
  const app = `${imports}
${sourceImports}
import { useDesignSystemComponentProps } from '@app-studio/components/theme';
declare module '@app-studio/components/theme' {
  interface DesignSystemComponentRegistry { 'community-button': { tone?: 'info' | 'success' }; }
}
export function useCommunityDesign(): 'info' | 'success' | undefined {
  return useDesignSystemComponentProps('community-button').tone;
}
console.log(${uses}, ${sourceUses});\n`;
  await writeFile(join(fixture, 'App.tsx'), app);
  await writeFile(
    join(fixture, 'index.html'),
    '<script type="module" src="/App.tsx"></script>'
  );
  for (const conditions of [[], ['react-native']]) {
    await writeFile(
      join(fixture, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          strict: true,
          skipLibCheck: true,
          noEmit: true,
          esModuleInterop: true,
          resolveJsonModule: true,
          jsx: 'react-jsx',
          module: 'esnext',
          moduleResolution: 'bundler',
          target: 'es2022',
          customConditions: conditions,
          moduleSuffixes: conditions.length ? ['.native', ''] : [''],
        },
        files: ['App.tsx'],
      })
    );
    run(resolve(root, 'node_modules/.bin/tsc'), ['-p', 'tsconfig.json']);
  }

  const ssr = `import React from 'react'; import { renderToString } from 'react-dom/server';
import { Button } from '@app-studio/components/button';
import { DesignSystemProvider } from '@app-studio/components/theme';
console.log(renderToString(React.createElement(DesignSystemProvider, {},
React.createElement(Button, {}, 'SSR button'))));`;
  const cjs =
    "const { Button } = require('@app-studio/components/button'); console.log(typeof Button.render)";
  const render = run(process.execPath, ['--input-type=module', '-e', ssr]);
  assert.match(render, /<button.*SSR button.*<\/button>/s);
  assert.equal(run(process.execPath, ['-e', cjs]).trim(), 'function');
  await viteBuild({
    root: fixture,
    configFile: false,
    logLevel: 'warn',
    build: {
      write: false,
      rollupOptions: {
        onwarn(warning, warn) {
          if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning);
        },
      },
    },
  });
  console.log(
    'Tarballs passed Vite, Node ESM SSR, CommonJS, native export resolution and TypeScript for npm + source.'
  );
  if (testNative) {
    const { runBuild } = await import('metro');
    const { getDefaultConfig } = await import('@react-native/metro-config');
    const config = getDefaultConfig(fixture);
    // Local peer packages in this fixture are existing installed dependencies.
    config.watchFolders = [fixture, resolve(root, 'node_modules')];
    config.maxWorkers = 2;
    config.resolver.useWatchman = false;
    config.resolver.nodeModulesPaths = [join(root, 'node_modules')];
    config.transformer = { ...config.transformer, enableBabelRCLookup: false };
    for (const platform of ['ios', 'android']) {
      await runBuild(config, {
        entry: 'App.tsx',
        platform,
        dev: false,
        minify: true,
        out: join(fixture, platform + '.js'),
      });
      console.log(`Metro ${platform} release-mode bundle passed.`);
    }
  }
} finally {
  await rm(fixture, { recursive: true, force: true });
}
