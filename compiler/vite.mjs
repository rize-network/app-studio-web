import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import ts from 'typescript';

const { createStyleRegistry, extractUtilityClasses } = createRequire(
  import.meta.url
)('app-studio');

// shortcut: only independent layout properties are extracted, expand after
// comparing cascade, theme and responsive behavior against the runtime.
const numeric = new Set([
  'gap',
  'padding',
  'margin',
  'width',
  'height',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
  'borderRadius',
  'opacity',
]);
const keywords = {
  display: ['block', 'flex', 'inline-flex', 'grid', 'none'],
  flexDirection: ['row', 'row-reverse', 'column', 'column-reverse'],
  alignItems: ['center', 'stretch', 'flex-start', 'flex-end', 'baseline'],
  justifyContent: [
    'center',
    'space-between',
    'space-around',
    'space-evenly',
    'flex-start',
    'flex-end',
  ],
};
const html = new Set([
  'div',
  'section',
  'article',
  'main',
  'nav',
  'span',
  'aside',
  'header',
  'footer',
]);
const prefix = 'virtual:app-studio-static/';
const styleLiteral = (attr) => {
  const value = attr.initializer;
  if (!value) return;
  if (ts.isStringLiteral(value)) return value.text;
  if (
    ts.isJsxExpression(value) &&
    value.expression &&
    ts.isNumericLiteral(value.expression)
  ) {
    return Number(value.expression.text);
  }
};

export function extractStaticStyles(code, id) {
  if (
    !/\.[jt]sx$/.test(id) ||
    /\.(native|ios|android)\.[jt]sx$/.test(id) ||
    !code.includes('app-studio')
  )
    return;
  const source = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true);
  const imports = new Set();
  for (const node of source.statements) {
    if (
      !ts.isImportDeclaration(node) ||
      node.moduleSpecifier.text !== 'app-studio'
    )
      continue;
    const bindings = node.importClause?.namedBindings;
    if (
      !bindings ||
      !ts.isNamedImports(bindings) ||
      node.importClause.isTypeOnly
    )
      continue;
    for (const binding of bindings.elements) {
      if (
        !binding.isTypeOnly &&
        (binding.propertyName ?? binding.name).text === 'Element'
      )
        imports.add(binding);
    }
  }
  if (!imports.size) return;
  const options = { jsx: ts.JsxEmit.Preserve, noLib: true, noResolve: true };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (file) => (file === id ? source : undefined);
  const checker = ts.createProgram([id], options, host).getTypeChecker();
  const registry = createStyleRegistry();
  const edits = [];

  function visit(node) {
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      ts.isIdentifier(node.tagName) &&
      imports.has(checker.getSymbolAtLocation(node.tagName)?.declarations?.[0])
    ) {
      const seen = new Set();
      const styles = {};
      const attributes = [];
      for (const attr of node.attributes.properties) {
        if (!ts.isJsxAttribute(attr) || !ts.isIdentifier(attr.name))
          return ts.forEachChild(node, visit);
        const name = attr.name.text;
        if (seen.has(name)) return ts.forEachChild(node, visit);
        seen.add(name);
        if (
          /^(?:aria-|data-)[a-z0-9-]+$/.test(name) ||
          ['id', 'key', 'ref', 'role', 'title'].includes(name)
        )
          continue;
        const value = styleLiteral(attr);
        if (name === 'as' && html.has(value)) continue;
        if (
          !(
            numeric.has(name) &&
            typeof value === 'number' &&
            Number.isFinite(value) &&
            value >= 0
          ) &&
          !Object.hasOwn(keywords, name)
        )
          return ts.forEachChild(node, visit);
        if (Object.hasOwn(keywords, name) && !keywords[name].includes(value))
          return ts.forEachChild(node, visit);
        styles[name] = value;
        attributes.push(attr);
      }
      if (attributes.length) {
        const names = extractUtilityClasses(
          styles,
          (color) => color,
          {},
          {},
          registry
        );
        if (names.length) {
          edits.push([
            attributes[0].getStart(source),
            attributes[0].end,
            `className="${names.join(' ')}"`,
          ]);
          for (const attr of attributes.slice(1))
            edits.push([attr.getFullStart(), attr.end, '']);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (!edits.length) return;
  for (const [start, end, value] of edits.sort((a, b) => b[0] - a[0])) {
    code = code.slice(0, start) + value + code.slice(end);
  }
  return { code, css: registry.getServerStyles() };
}

export function appStudioStaticStyles() {
  const sheets = new Map();
  return {
    name: 'app-studio-static-styles',
    apply: 'build',
    enforce: 'pre',
    resolveId(id) {
      if (id.startsWith(prefix)) return '\0' + id;
    },
    load(id) {
      return sheets.get(id);
    },
    transform(code, id) {
      if (id.includes('/node_modules/')) return;
      const result = extractStaticStyles(code, id);
      if (!result) return;
      const name =
        prefix +
        createHash('sha256').update(result.css).digest('hex').slice(0, 16) +
        '.css';
      sheets.set('\0' + name, result.css);
      return { code: result.code + `\nimport "${name}";\n`, map: null };
    },
  };
}
