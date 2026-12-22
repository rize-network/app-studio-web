import { findGuide, normalizeDocName } from './pages/docs/docs.config';

/** Guides, and the longer notes next to a component (`Name-topic.md`). */
const sources = import.meta.glob<string>(
  ['/docs/guides/*.mdx', '/docs/components/*-*.{md,mdx}'],
  { query: '?raw', import: 'default' }
);

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim());
/** MDX has no Markdown tables: write them as JSX, outside of code blocks. */
export function markdownTables(source: string) {
  return source
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part) =>
      part.startsWith('```')
        ? part
        : part.replace(
            /^\|.*\|\n\|[ :|-]+\|\n(?:\|.*\|(?:\n|$))+/gm,
            (table) => {
              const [head, , ...rows] = table.trim().split('\n');
              const line = (row: string, tag: string) =>
                `<tr>${cells(row)
                  .map((cell) => `<${tag}>${cell}</${tag}>`)
                  .join('')}</tr>`;
              return [
                '<table>',
                '<thead>',
                line(head, 'th'),
                '</thead>',
                '<tbody>',
                ...rows.map((row) => line(row, 'td')),
                '</tbody>',
                '</table>',
                '',
              ].join('\n');
            }
          )
    )
    .join('');
}

/** Only the page being read is downloaded. */
export async function loadGuide(name?: string): Promise<string | undefined> {
  const wanted = normalizeDocName(findGuide(name)?.slug || name || '');
  const path = Object.keys(sources).find(
    (file) =>
      normalizeDocName(
        file
          .split('/')
          .pop()!
          .replace(/\.[^.]+$/, '')
      ) === wanted
  );
  return path && markdownTables(await sources[path]());
}
