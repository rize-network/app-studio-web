import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import { extractStaticStyles } from '../compiler/vite.mjs';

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
const extracted = render({ className });
assert.equal(extracted.html, dynamic.html);
assert.equal(compiled.css, dynamic.css);
assert.equal(extracted.css, '');

function median(props) {
  for (let index = 0; index < 15; index++) render(props);
  const samples = Array.from({ length: 51 }, () => {
    const start = performance.now();
    render(props);
    return performance.now() - start;
  }).sort((a, b) => a - b);
  return samples[25].toFixed(2);
}

console.log(
  `Runtime CSS: ${
    gzipSync(dynamic.css).length
  } bytes gzip generated per SSR registry; median render ${median(styles)} ms`
);
console.log(
  `Extracted CSS: ${
    gzipSync(compiled.css).length
  } bytes gzip in the static stylesheet; median render ${median({
    className,
  })} ms`
);
