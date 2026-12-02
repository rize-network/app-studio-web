import assert from 'node:assert/strict';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

async function resolveRegistrySources(components) {
  const { items } = JSON.parse(
    await readFile('.app-studio/registry-lock.json', 'utf8')
  );
  return Object.fromEntries(
    components.map((component) => {
      const matches = Object.entries(items).filter(([url]) =>
        new URL(url).pathname.endsWith('/' + component + '.json')
      );
      if (matches.length !== 1)
        throw new Error(
          `Install exactly one ${component} entry into this fixture first.`
        );
      return [
        '@app-studio/components/' + component,
        resolve(matches[0][1].entry),
      ];
    })
  );
}

const standaloneFixture = ['mounts', 'gallery', 'source-gallery'].find((name) =>
  process.argv.includes('--' + name)
);
if (standaloneFixture) {
  const sourceGallery = standaloneFixture === 'source-gallery';
  const entry = sourceGallery ? 'gallery' : standaloneFixture;
  await build({
    configFile: false,
    logLevel: 'warn',
    base: './',
    plugins: [
      {
        name: 'standalone-fixture',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace('/main.tsx', `/${entry}.tsx`),
        },
      },
      react(),
    ],
    resolve: {
      alias: sourceGallery
        ? await resolveRegistrySources([
            'avatar',
            'button',
            'checkbox',
            'modal',
            'tabs',
            'theme',
          ])
        : {},
    },
    build: { outDir: resolve('dist', standaloneFixture), emptyOutDir: true },
  });
  process.exit(0);
}

const compareCompiler = process.argv.includes('--compiler');
const appStudioOnly = process.argv.includes('--app-studio-only');
const targets = compareCompiler
  ? ['source-off', 'source-on']
  : appStudioOnly
  ? ['app-studio']
  : ['app-studio', 'tailwind', 'tamagui'];
const sourceAliases = compareCompiler
  ? await resolveRegistrySources(['sign-in', 'settings-panel', 'theme'])
  : {};
const screens = [false, true].flatMap((mode) =>
  targets.map((name) => [mode, name])
);
if (!compareCompiler && !appStudioOnly) {
  screens.push([true, 'app-studio-engine'], [true, 'tailwind-engine']);
}
const measurements = {};
const reactPackage = /\/node_modules\/(react|react-dom|scheduler)\//;
const enginePackage =
  /\/node_modules\/(app-studio|color-convert|color-name|hyphenate-style-name)\//;

for (const [settings, name] of screens) {
  const plugins = [react()];
  let extractedModules = 0;
  if (name === 'source-on') {
    const { appStudioStaticStyles } = await import('app-studio/vite');
    const plugin = appStudioStaticStyles();
    plugins.push({
      ...plugin,
      transform(code, id) {
        const result = plugin.transform.call(this, code, id);
        if (result) extractedModules++;
        return result;
      },
    });
  }
  if (name === 'tailwind' || name === 'tailwind-engine') {
    const { default: tailwind } = await import('@tailwindcss/vite');
    plugins.push(tailwind());
  }
  const path = settings ? 'settings-' + name : name;
  const stylingOnly = name.endsWith('-engine');
  const screen = compareCompiler
    ? settings
      ? 'settings-app-studio'
      : 'app-studio'
    : name === 'app-studio'
    ? settings
      ? 'composed-settings'
      : 'composed-sign-in'
    : path;
  const outDir = resolve('dist', path);
  await mkdir(outDir, { recursive: true });
  const result = await build({
    configFile: false,
    logLevel: 'warn',
    base: './',
    plugins,
    define: { __BENCH_SETTINGS__: JSON.stringify(settings) },
    resolve: {
      alias: {
        ...sourceAliases,
        'benchmark-screen': resolve(screen + '.tsx'),
        '@/lib/utils': resolve('cn.ts'),
        cn: resolve('cn.ts'),
      },
    },
    build: {
      outDir,
      target: 'es2022',
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
      rollupOptions: stylingOnly
        ? {
            output: {
              onlyExplicitManualChunks: true,
              manualChunks(id) {
                const path = id.replaceAll('\\', '/');
                if (reactPackage.test(path)) return 'react-runtime';
                if (enginePackage.test(path)) return 'app-studio-engine';
              },
            },
          }
        : undefined,
    },
  });
  const outputs = result.output;
  const entry = outputs.find((item) => item.type === 'chunk' && item.isEntry);
  const initial = new Set();
  function visit(path) {
    if (initial.has(path)) return;
    initial.add(path);
    const chunk = outputs.find((item) => item.fileName === path);
    if (chunk?.type === 'chunk') for (const dep of chunk.imports) visit(dep);
  }
  visit(entry.fileName);
  if (stylingOnly) {
    const chunks = outputs.filter(
      (file) => file.type === 'chunk' && initial.has(file.fileName)
    );
    const reactRuntime = chunks.find((file) => file.name === 'react-runtime');
    assert(reactRuntime, `${path} must measure React in a separate file`);
    const engine = chunks.find((file) => file.name === 'app-studio-engine');
    assert.equal(Boolean(engine), name === 'app-studio-engine');
    for (const chunk of chunks) {
      for (const [id, module] of Object.entries(chunk.modules)) {
        if (!module.renderedLength) continue;
        const source = id.replaceAll('\\', '/');
        if (reactPackage.test(source)) assert.equal(chunk, reactRuntime);
        if (enginePackage.test(source)) assert.equal(chunk, engine);
        if (chunk === engine) {
          assert(enginePackage.test(source), `${id} reached the engine file`);
        }
      }
    }
  }
  const packages = new Set();
  const appStudioModules = new Set();
  for (const path of initial) {
    const chunk = outputs.find((file) => file.fileName === path);
    for (const [id, module] of Object.entries(chunk.modules)) {
      if (!module.renderedLength) continue;
      const packagePath = id
        .replaceAll('\\', '/')
        .split('/node_modules/')
        .slice(1)
        .at(-1);
      if (!packagePath) continue;
      const parts = packagePath.split('/');
      const packageName = parts
        .slice(0, parts[0].startsWith('@') ? 2 : 1)
        .join('/');
      packages.add(packageName);
      if (
        packageName === 'app-studio' ||
        packageName === '@app-studio/components'
      ) {
        appStudioModules.add(packagePath);
      }
    }
  }
  if (name === 'app-studio' || name.endsWith('-engine')) {
    const allModules = outputs
      .filter((item) => item.type === 'chunk')
      .flatMap((item) =>
        Object.keys(item.modules).map((id) => id.replaceAll('\\', '/'))
      );
    const components = allModules.filter((id) =>
      id.includes('/node_modules/@app-studio/components/')
    );
    if (name === 'app-studio') {
      assert(
        packages.has('app-studio') && packages.has('@app-studio/components'),
        `${path} must render both packages`
      );
      assert(
        !components.some((id) =>
          /\/dist\/(web\.esm|web\.cjs|presets)|designSystem\.page/.test(id)
        ),
        `${path} reached the component barrel, presets or demo pages`
      );
      assert(
        !allModules.some((id) =>
          /\/node_modules\/(formik|react-router[^/]*)\//.test(id)
        ),
        `${path} reached an unrelated integration`
      );
    } else {
      assert.equal(
        components.length,
        0,
        `${path} reached the component library`
      );
      assert.equal(
        packages.has('app-studio'),
        name === 'app-studio-engine',
        `${path} engine dependency`
      );
    }
  }
  const js = [...initial].reduce(
    (bytes, path) =>
      bytes +
      gzipSync(outputs.find((file) => file.fileName === path).code).length,
    0
  );
  const files = await readdir(outDir, { recursive: true });
  const css = (
    await Promise.all(
      files
        .filter((file) => file.endsWith('.css'))
        .map(
          async (file) => gzipSync(await readFile(resolve(outDir, file))).length
        )
    )
  ).reduce((a, b) => a + b, 0);
  measurements[path] = {
    jsGzip: js,
    cssGzip: css,
    packages: [...packages].sort(),
    appStudioModules: [...appStudioModules].sort(),
  };
  console.log(
    `${path}: ${js} bytes initial JS gzip from ${
      packages.size
    } npm packages, ${css} bytes emitted CSS gzip, ${
      files.filter((file) => file.endsWith('.js') && !initial.has(file)).length
    } lazy JS chunks`
  );
  if (name === 'source-on')
    console.log(`${path}: ${extractedModules} modules with extracted styles`);
}

if (!compareCompiler && !appStudioOnly) {
  const names = [
    'app-studio',
    '@app-studio/components',
    'tailwindcss',
    'react',
    'tamagui',
    'vite',
  ];
  const versions = Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [
        name,
        JSON.parse(
          await readFile(resolve('node_modules', name, 'package.json'), 'utf8')
        ).version,
      ])
    )
  );
  await writeFile(
    resolve('dist/comparison-results.json'),
    JSON.stringify({ versions, measurements }, null, 2) + '\n'
  );
}

for (const compiled of compareCompiler || appStudioOnly ? [] : [false, true]) {
  const name = compiled ? 'styles-on' : 'styles-off';
  const { appStudioStaticStyles } = await import('@app-studio/components/vite');
  const result = await build({
    configFile: false,
    base: './',
    logLevel: 'warn',
    plugins: [
      {
        name: 'styles-fixture',
        transformIndexHtml: {
          order: 'pre',
          handler: (html) => html.replace('/main.tsx', '/styles.tsx'),
        },
      },
      react(),
      ...(compiled ? [appStudioStaticStyles()] : []),
    ],
    build: {
      outDir: resolve('dist', name),
      target: 'es2022',
      emptyOutDir: true,
    },
  });
  const assets = (pattern) =>
    result.output
      .filter((item) => pattern.test(item.fileName))
      .reduce(
        (bytes, item) => bytes + gzipSync(item.code ?? item.source).length,
        0
      );
  console.log(
    `${name}: ${assets(/\.js$/)} bytes JS gzip, ${assets(
      /\.css$/
    )} bytes CSS gzip`
  );
}

if (compareCompiler && process.argv.includes('--ssr')) {
  const { appStudioStaticStyles } = await import('app-studio/vite');
  const renderers = [];
  for (const enabled of [false, true]) {
    const outDir = resolve(
      'dist',
      enabled ? 'source-ssr-on' : 'source-ssr-off'
    );
    const output = await build({
      configFile: false,
      logLevel: 'warn',
      plugins: [react(), ...(enabled ? [appStudioStaticStyles()] : [])],
      resolve: { alias: sourceAliases },
      build: { ssr: resolve('compiler-ssr.tsx'), outDir, emptyOutDir: true },
    });
    const entry = output.output.find(
      (item) => item.type === 'chunk' && item.isEntry
    );
    const { renderScreen } = await import(
      pathToFileURL(resolve(outDir, entry.fileName))
    );
    renderers.push(renderScreen);
  }

  const normalize = (html) =>
    html.replace(
      /class="([^"]*)"/g,
      (_, classes) => 'class="' + classes.split(' ').sort().join(' ') + '"'
    );
  const median = (times) =>
    times.sort((a, b) => a - b)[Math.floor(times.length / 2)].toFixed(3);
  for (const screen of ['sign-in', 'settings']) {
    for (const mode of ['light', 'dark']) {
      const [runtime, extracted] = renderers.map((render) =>
        render(screen, mode)
      );
      assert.equal(
        normalize(runtime.html),
        normalize(extracted.html),
        `${screen} SSR HTML changed in ${mode}`
      );
      const times = [[], []];
      for (let run = 0; run < 110; run++) {
        for (const index of run % 2 ? [1, 0] : [0, 1]) {
          const start = performance.now();
          renderers[index](screen, mode);
          if (run >= 30) times[index].push(performance.now() - start);
        }
      }
      console.log(
        `${screen} SSR ${mode}: ${median(times[0])} → ${median(
          times[1]
        )} ms median, ${Buffer.byteLength(runtime.css)} → ${Buffer.byteLength(
          extracted.css
        )} bytes runtime CSS`
      );
    }
  }
}
