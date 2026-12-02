import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { extractStaticStyles } from 'app-studio/vite';

const require = createRequire(import.meta.url);
const engineRequire = createRequire(require.resolve('app-studio'));
const React = engineRequire('react');
const { renderToString } = engineRequire('react-dom/server');
const {
  Element,
  Horizontal,
  StyleRegistry,
  createStyleRegistry,
} = require('app-studio');
const wrapping = process.argv.includes('--wrapping');
const Component = wrapping ? Horizontal : Element;
const styles = wrapping
  ? { gap: 16, alignItems: 'center', flexWrap: 'wrap' }
  : { padding: 16, gap: 8, display: 'flex', alignItems: 'center' };
const jsx = wrapping
  ? "import { Horizontal } from 'app-studio'; <Horizontal gap={16} alignItems='center' flexWrap='wrap' />"
  : "import { Element } from 'app-studio'; <Element padding={16} gap={8} display='flex' alignItems='center' />";
const compiled = extractStaticStyles(jsx, '/fixture.tsx');
const className = compiled.code.match(/className="([^"]+)"/)[1];

function render(props) {
  const registry = createStyleRegistry();
  const tree = React.createElement(
    StyleRegistry,
    { registry },
    Array.from({ length: 100 }, (_, key) =>
      React.createElement(Component, { ...props, key }, 'Item')
    )
  );
  const html = renderToString(tree);
  return { html, css: registry.getServerStyles() };
}

const dynamic = render(styles);
assert.equal(compiled.css, dynamic.css);
const fixtures = [
  { name: 'Runtime styles', props: styles },
  ...(wrapping
    ? []
    : [{ name: 'Stylesheet with runtime style lookup', props: { className } }]),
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
  `The stylesheet totals ${gzipSync(compiled.css).length} bytes gzip.`
);
for (const [index, { name }] of fixtures.entries()) {
  const sorted = samples[index].sort((a, b) => a - b);
  const median = (sorted[repetitions / 2 - 1] + sorted[repetitions / 2]) / 2;
  console.log(`${name}: ${median.toFixed(3)} ms median for 100 elements`);
}
