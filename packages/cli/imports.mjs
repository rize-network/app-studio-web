import { posix } from 'node:path';

const scriptExtension = /\.[jt]sx?$/i;

export async function localizeImports(file, source, entries) {
  if (!entries.size || !scriptExtension.test(file)) return source;

  const { parse } = await import('@babel/parser');
  const plugins = [];
  if (/\.tsx?$/i.test(file)) plugins.push('typescript');
  if (/\.(?:jsx?|tsx)$/i.test(file)) plugins.push('jsx');
  let program;
  try {
    ({ program } = parse(source, {
      plugins,
      sourceType: 'unambiguous',
      createImportExpressions: true,
      attachComment: false,
    }));
  } catch (error) {
    throw new Error(
      `Cannot rewrite registry imports in ${file}: ${error.message}`
    );
  }

  const edits = [];
  function visit(node) {
    let specifier = node.source;
    if (node.type === 'TSImportType') specifier = node.argument;
    if (node.type === 'TSModuleDeclaration' && program.sourceType === 'module')
      specifier = node.id;
    if (specifier?.type === 'StringLiteral' && entries.has(specifier.value)) {
      const entry = entries.get(specifier.value).replace(scriptExtension, '');
      const relative = posix.relative(posix.dirname(file), entry);
      edits.push({
        start: specifier.start,
        end: specifier.end,
        value: JSON.stringify(
          relative.startsWith('.') ? relative : './' + relative
        ),
      });
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) {
          if (child?.type) visit(child);
        }
      } else if (value?.type) {
        visit(value);
      }
    }
  }

  visit(program);
  for (const { start, end, value } of edits.sort((a, b) => b.start - a.start)) {
    source = source.slice(0, start) + value + source.slice(end);
  }
  return source;
}
