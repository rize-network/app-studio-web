import assert from 'node:assert/strict';
import { mkdtemp, realpath, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { build } from 'vite';
import {
  appStudioStaticStyles,
  extractStaticStyles,
} from '../compiler/vite.mjs';

const source = `import { Element as Box } from 'app-studio';
export const Component = ({ size, props }) => <>
  <Box as="section" padding={16} display="flex" aria-label="Example" />
  <Box padding={size} />
  <Box padding={16} {...props} />
  <Box padding={16} on={{ hover: { padding: 20 } }} />
</>;
export function Other(Box) { return <Box padding={16} />; }`;

test('extracts literal layout styles and preserves dynamic, stateful and shadowed uses', () => {
  const { code, css } = extractStaticStyles(source, '/example.tsx');
  assert.match(code, /className="pg-16px dy-flex" aria-label="Example"/);
  assert.match(css, /\.pg-16px\s*\{\s*padding: 16px/);
  assert.match(code, /padding=\{size\}/);
  assert.match(code, /padding=\{16\} \{\.\.\.props\}/);
  assert.match(code, /padding=\{16\} on=/);
  assert.match(code, /function Other\(Box\) \{ return <Box padding=\{16\}/);
  assert.equal(extractStaticStyles(source, '/example.native.tsx'), undefined);
});

test('Vite emits matching classes and CSS', async (t) => {
  const root = await realpath(
    await mkdtemp(join(tmpdir(), 'app-studio-compiler-'))
  );
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(
    join(root, 'index.html'),
    '<script type="module" src="/main.tsx"></script>'
  );
  await writeFile(join(root, 'main.tsx'), `${source}\nconsole.log(Component);`);
  const result = await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [appStudioStaticStyles()],
    build: { write: false, rollupOptions: { external: ['app-studio'] } },
  });
  const outputs = [result].flat().flatMap((entry) => entry.output);
  assert.match(outputs.find((item) => item.type === 'chunk').code, /pg-16px/);
  assert.match(
    outputs.find((item) => item.fileName.endsWith('.css')).source,
    /padding:16px/
  );
});
