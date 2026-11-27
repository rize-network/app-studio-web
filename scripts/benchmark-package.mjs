import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const cases = {
  button: 'Button',
  'sign-in': 'SignIn',
  'settings-panel': 'SettingsPanel',
};
const limits = JSON.parse(
  await readFile('registry/bundle-budget.json', 'utf8')
);

for (const [entry, symbol] of Object.entries(cases)) {
  const result = await build({
    stdin: {
      contents: `import { ${symbol} } from '@app-studio/components/${entry}'; console.log(${symbol});`,
      resolveDir: process.cwd(),
    },
    bundle: true,
    minify: true,
    write: false,
    platform: 'browser',
    metafile: true,
    external: ['react', 'react-dom', 'react/jsx-runtime', 'lucide-react/*'],
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const inputs = Object.keys(result.metafile.inputs).filter(
    (file) => file !== '<stdin>'
  );
  assert(
    !inputs.some((file) =>
      /formik|react-router|zustand|presets\.esm|designSystem\.page/i.test(file)
    ),
    `${entry} reaches an unrelated module:\n${inputs.join('\n')}`
  );
  const bytes = result.outputFiles[0].contents;
  const gzip = gzipSync(bytes).length;
  console.log(
    `${entry}: ${bytes.length} bytes JS, ${gzip} gzip, ${inputs.length} input modules`
  );
  if (process.argv.includes('--check'))
    assert(
      gzip <= limits[entry],
      `${entry}: exceeds ${limits[entry]} bytes gzip`
    );
}
