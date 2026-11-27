import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { extractStaticStyles } from 'app-studio/vite';

const require = createRequire(import.meta.url);
const engineRequire = createRequire(require.resolve('app-studio'));
const React = engineRequire('react');
const { renderToString } = engineRequire('react-dom/server');
const { Element, StyleRegistry, createStyleRegistry } = require('app-studio');
const styles = { padding: 16, gap: 8, display: 'flex', alignItems: 'center' };
const jsx =
  "import { Element } from 'app-studio'; <Element padding={16} gap={8} display='flex' alignItems='center' />";
const compiled = extractStaticStyles(jsx, '/fixture.tsx');
const className = compiled.code.match(/className="([^"]+)"/)[1];

function render(props) {
  const registry = createStyleRegistry();
  const tree = React.createElement(
    StyleRegistry,
    { registry },
    Array.from({ length: 100 }, (_, key) =>
      React.createElement(Element, { ...props, key }, 'Item')
    )
  );
  const html = renderToString(tree);
  return { html, css: registry.getServerStyles() };
}

const dynamic = render(styles);
assert.equal(compiled.css, dynamic.css);
const fixtures = [
  { name: 'Runtime styles', props: styles },
  { name: 'Stylesheet with runtime style lookup', props: { className } },
  {
    name: 'Stylesheet with compiled style lookup',
    props: { className, __appStudioStatic: true },
  },
];

for (const { props } of fixtures.slice(1)) {
  const result = render(props);
  assert.equal(result.html, dynamic.html);
  assert.equal(result.css, '');
}

const samples = fixtures.map(() => []);
const warmup = 30;
const repetitions = 90;
for (let repetition = 0; repetition < warmup + repetitions; repetition++) {
  for (let offset = 0; offset < fixtures.length; offset++) {
    const index = (offset + repetition) % fixtures.length;
    const start = performance.now();
    render(fixtures[index].props);
    if (repetition >= warmup) samples[index].push(performance.now() - start);
  }
}

console.log(
  `The four CSS rules total ${gzipSync(compiled.css).length} bytes gzip.`
);
for (const [index, { name }] of fixtures.entries()) {
  const sorted = samples[index].sort((a, b) => a - b);
  const median = (sorted[repetitions / 2 - 1] + sorted[repetitions / 2]) / 2;
  console.log(`${name}: ${median.toFixed(3)} ms median for 100 elements`);
}
