import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  mkdtemp,
  cp,
  mkdir,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build as viteBuild } from 'vite';
import ts from 'typescript';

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
const linkPeer = (peer) =>
  symlink(resolve(root, 'node_modules', peer), join(modules, peer), 'dir');
const buildBrowser = () =>
  viteBuild({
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
  const basePeers = [
    'react',
    'react-dom',
    'scheduler',
    'color-name',
    '@types',
    'react-helmet-async',
  ];
  const integrationPeers = [
    'zustand',
    'lucide-react',
    'lucide-react-native',
    'react-router-dom',
    'react-router',
    '@remix-run',
    'react-native',
    'react-native-svg',
    'react-native-linear-gradient',
  ];
  await mkdir(join(modules, '@app-studio'));
  for (const peer of basePeers) await linkPeer(peer);
  const engineSource = await realpath('node_modules/app-studio');
  const engine = await pack(
    process.env.APP_STUDIO_ENGINE_ARCHIVE || engineSource,
    'app-studio'
  );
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
  if (engineManifest.exports?.['./vite']) {
    await symlink(
      resolve(root, 'node_modules/typescript'),
      join(modules, 'typescript'),
      'dir'
    );
    run(process.execPath, [
      '--input-type=module',
      '-e',
      `import assert from 'node:assert/strict';
      import { extractStaticStyles } from 'app-studio/vite';
      const result = extractStaticStyles("import { Element } from 'app-studio'; <Element gap={4} />", '/entry.tsx');
      assert.match(result.code, /className="gp-4px"/);
      assert.match(result.css, /gap: 4px/);`,
    ]);
  }
  const library = await pack(
    await packageSource('app-studio-components-', root),
    '@app-studio/components'
  );
  const cli = await pack(
    await packageSource('app-studio-cli-', resolve('packages/cli')),
    '@app-studio/cli'
  );
  await linkPeer('semver');
  await mkdir(join(modules, '@babel'));
  await linkPeer('@babel/parser');
  const { runInstall } = await import(
    pathToFileURL(join(cli, 'install.mjs')).href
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

  await writeFile(
    join(fixture, 'index.html'),
    '<script type="module" src="/App.tsx"></script>'
  );
  const button = `import React from 'react';
import { Button } from '@app-studio/components/button';
import { DesignSystemProvider } from '@app-studio/components/theme';
const app = React.createElement(DesignSystemProvider, {},
  React.createElement(Button, {}, 'SSR button'));`;
  const render = run(process.execPath, [
    '--input-type=module',
    '-e',
    `${button}
import { renderToString } from 'react-dom/server';
console.log(renderToString(app));`,
  ]);
  assert.match(render, /<button.*SSR button.*<\/button>/s);
  const cjs =
    "const { Button } = require('@app-studio/components/button'); console.log(typeof Button.render)";
  assert.equal(run(process.execPath, ['-e', cjs]).trim(), 'function');
  await writeFile(join(fixture, 'App.tsx'), `${button}\nconsole.log(app);\n`);
  await buildBrowser();
  console.log(
    'Button passed Vite, SSR and CommonJS without optional integration peers.'
  );

  for (const peer of integrationPeers) await linkPeer(peer);
  await writeFile(
    join(fixture, 'App.tsx'),
    "import { FormikTextField } from '@app-studio/components/formik'; console.log(FormikTextField);\n"
  );
  await assert.rejects(
    buildBrowser(),
    (error) =>
      /formik/.test(error.message) &&
      /@app-studio\/components/.test(error.message)
  );
  await linkPeer('formik');
  await buildBrowser();
  console.log(
    'Formik reports the missing peer and builds after it is installed.'
  );

  const legacy = run(process.execPath, [
    '-e',
    `const React = require('react');
    const { renderToString } = require('react-dom/server');
    const { DatePicker, DesignSystemProvider } = require('@app-studio/components');
    const input = React.createElement(DatePicker, { defaultValue: '2026-01-02' });
    console.log(renderToString(React.createElement(DesignSystemProvider, {}, input)));`,
  ]);
  assert.match(legacy, /<input[^>]*type="date"[^>]*value="2026-01-02"/);
  console.log('The legacy CommonJS root renders DatePicker without date-fns.');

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
  const communityURL = 'https://community.example/registry/theme-badge.json';
  const themeURL = new URL('theme.json', registry).href;
  for (const ref of [...Object.keys(pilot), 'theme', communityURL]) {
    const messages = [];
    await runInstall({
      directory: fixture,
      registry,
      ref,
      platform: 'universal',
      load: async (url) => {
        if (url === communityURL)
          return {
            name: 'theme-badge',
            title: 'Theme badge',
            author: 'Consumer fixture',
            type: 'registry:ui',
            registryDependencies: [themeURL],
            meta: {
              appStudio: {
                entry: 'theme-badge.ts',
                engine: '>=0.9.5',
                version: '1.0.0',
                license: 'MIT',
                platforms: ['web', 'ios', 'android'],
                registryImports: { '@app-studio/components/theme': themeURL },
              },
            },
            files: [
              {
                path: 'theme-badge.ts',
                content: `import { useDesignSystemComponentProps } from '@app-studio/components/theme';
declare module '@app-studio/components/theme' {
  interface DesignSystemComponentRegistry { 'theme-badge': { tone?: 'neutral' | 'positive' }; }
}
export function useThemeBadgeTone(): 'neutral' | 'positive' | undefined {
  return useDesignSystemComponentProps('theme-badge').tone;
}`,
              },
            ],
          };
        const item = JSON.parse(
          await readFile(
            join(
              library,
              'dist/registry',
              new URL(url).pathname.split('/').pop()
            ),
            'utf8'
          )
        );
        const metadata = item.meta.appStudio;
        assert.equal(
          metadata.version,
          packageInfo.version,
          `Registry item ${item.name} uses a different version from the package`
        );
        const dependencies = [
          ...(item.dependencies ?? []),
          ...Object.values(metadata.dependencies ?? {}).flat(),
        ];
        const ownDependencies = dependencies.filter(
          (name) =>
            name === packageInfo.name || name.startsWith(`${packageInfo.name}@`)
        );
        assert.deepEqual(
          ownDependencies,
          [],
          `Registry item ${item.name} requires the npm component package`
        );
        assert(
          item.files.every(
            ({ path, content }) =>
              !/\.[jt]sx?$/.test(path) ||
              !ts
                .preProcessFile(content, true, true)
                .importedFiles.some(
                  ({ fileName }) =>
                    fileName === packageInfo.name ||
                    fileName.startsWith(`${packageInfo.name}/`)
                )
          ),
          `Registry item ${item.name} still imports the npm component package`
        );
        return item;
      },
      report: (line) => messages.push(line),
    });
    await writeFile(
      join(fixture, `source-${ref === communityURL ? 'theme-badge' : ref}.ts`),
      `export * from './${messages[0].slice(7).replace(/\.[jt]sx?$/, '')}';\n`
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
import { useThemeBadgeTone } from './source-theme-badge';
import { mergeDesignSystemViews, useDesignSystemComponentLayers, useDesignSystemComponentProps } from '@app-studio/components/theme';
declare module '@app-studio/components/theme' {
  interface DesignSystemComponentRegistry { 'community-button': { tone?: 'info' | 'success'; views?: { container?: { color?: string } } }; }
}
export function useCommunityDesign(): 'info' | 'success' | undefined {
  return useDesignSystemComponentProps('community-button').tone;
}
export function useCommunityVariant() {
  type Views = { container?: { color?: string } };
  const instance: { views?: Views } = {};
  const { props, themeViews } = useDesignSystemComponentLayers('community-button', instance);
  return mergeDesignSystemViews<Views>(themeViews, { container: { color: 'theme-primary' } }, props.views);
}
console.log(${uses}, ${sourceUses}, useThemeBadgeTone);\n`;
  await writeFile(join(fixture, 'App.tsx'), app);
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

  await buildBrowser();
  console.log(
    'Tarballs passed Vite, Node ESM SSR, CommonJS, native export resolution and TypeScript for npm + source.'
  );

  await writeFile(
    join(fixture, 'mixed-ssr.tsx'),
    `import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@app-studio/components/button';
import { DesignSystemProvider as NpmTheme } from '@app-studio/components/theme';
import { DesignSystemProvider as SourceTheme } from './source-theme';
import { Button as SourceButton } from './source-button';
const config = (id: string, isDisabled: boolean) => ({
  metadata: { id, defaultAppearance: 'light' as const },
  components: { button: { isDisabled } }
});
export default renderToStaticMarkup(
  <NpmTheme config={config('outer', true)} inheritTheme>
    <SourceButton>Source with npm provider</SourceButton>
    <SourceTheme config={config('inner', false)} inheritTheme>
      <Button>npm with source provider</Button>
    </SourceTheme>
    <SourceButton>Source after nested provider</SourceButton>
  </NpmTheme>
);`
  );
  await viteBuild({
    root: fixture,
    configFile: false,
    logLevel: 'warn',
    ssr: { noExternal: [packageInfo.name] },
    build: {
      ssr: 'mixed-ssr.tsx',
      outDir: join(fixture, 'ssr'),
      rollupOptions: { output: { entryFileNames: 'mixed-ssr.mjs' } },
    },
  });
  const mixed = run(process.execPath, [
    '--input-type=module',
    '-e',
    "import html from './ssr/mixed-ssr.mjs'; console.log(html);",
  ]);
  const buttons = mixed.match(/<button\b[^>]*>[\s\S]*?<\/button>/g);
  assert.equal(buttons?.length, 3);
  assert.match(
    buttons[0],
    /<button\b[^>]* disabled=""[^>]*>.*Source with npm provider/s
  );
  assert.doesNotMatch(buttons[1], /<button\b[^>]* disabled=/);
  assert.match(buttons[1], /npm with source provider/);
  assert.match(
    buttons[2],
    /<button\b[^>]* disabled=""[^>]*>.*Source after nested provider/s
  );
  console.log('Nested themes are shared by npm and copied components in SSR.');

  await rename(library, join(fixture, 'packed-components'));
  await writeFile(
    join(fixture, 'App.tsx'),
    `import React from 'react';
import { DesignSystemProvider } from './source-theme';
import { useThemeBadgeTone } from './source-theme-badge';
${sourceImports}
console.log(<DesignSystemProvider>{null}</DesignSystemProvider>, ${sourceUses}, useThemeBadgeTone);\n`
  );
  await buildBrowser();
  console.log('Vite passed with copied source and no npm component package.');
  if (testNative) {
    const { runBuild } = await import('metro');
    const { getDefaultConfig } = await import('@react-native/metro-config');
    const config = getDefaultConfig(fixture);
    // Local peer packages in this fixture are existing installed dependencies.
    config.watchFolders = [fixture, resolve(root, 'node_modules')];
    config.maxWorkers = 2;
    config.resolver.useWatchman = false;
    config.resolver.nodeModulesPaths = [join(root, 'node_modules')];
    // The watch folder provides the installed React Native toolchain. Exclude
    // the optional animation peers there too, so Metro can't resolve them
    // from the repository when the consumer does not install them.
    config.resolver.blockList = [
      ...[config.resolver.blockList].flat().filter(Boolean),
      /[\\/]node_modules[\\/](?:react-native-reanimated|react-native-worklets)[\\/]/,
    ];
    config.transformer = {
      ...config.transformer,
      allowOptionalDependencies: true,
      enableBabelRCLookup: false,
    };

    await writeFile(
      join(fixture, 'NpmPilot.tsx'),
      `${imports}
import { DesignSystemProvider } from '@app-studio/components/theme';
console.log(DesignSystemProvider, ${uses});\n`
    );
    for (const [distribution, entry] of [
      ['source-only', 'App.tsx'],
      ['npm', 'NpmPilot.tsx'],
    ]) {
      if (distribution === 'npm')
        await rename(join(fixture, 'packed-components'), library);
      for (const platform of ['ios', 'android']) {
        await runBuild(config, {
          entry,
          platform,
          dev: false,
          minify: true,
          out: join(fixture, `${distribution}-${platform}.js`),
        });
        console.log(
          `Metro ${platform} ${distribution} release-mode bundle passed without Reanimated or Worklets.`
        );
      }
    }
  }
} finally {
  await rm(fixture, { recursive: true, force: true });
}
