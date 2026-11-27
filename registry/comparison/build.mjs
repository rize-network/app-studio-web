import { mkdir, readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const targets = ['app-studio', 'tailwind', 'tamagui'];
for (const [settings, name] of [false, true].flatMap((mode) =>
  targets.map((name) => [mode, name])
)) {
  const plugins = [react()];
  if (name === 'tailwind') {
    const { default: tailwind } = await import('@tailwindcss/vite');
    plugins.push(tailwind());
  }
  const path = settings ? 'settings-' + name : name;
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
        'benchmark-screen': resolve(path + '.tsx'),
        cn: resolve('cn.ts'),
      },
    },
    build: {
      outDir,
      target: 'es2022',
      emptyOutDir: true,
      chunkSizeWarningLimit: 900,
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
  console.log(
    `${path}: ${js} bytes initial JS gzip, ${css} bytes emitted CSS gzip, ${
      files.filter((file) => file.endsWith('.js') && !initial.has(file)).length
    } lazy JS chunks`
  );
}

for (const compiled of [false, true]) {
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
