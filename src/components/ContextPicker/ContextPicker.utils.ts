import type { ContextItem } from './ContextPicker.type';

export const foldText = (value: string): string =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const wordsOf = (value: string) =>
  foldText(value)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

/**
 * The items a query designates, best first. Every word typed has to start a word of the item, in any order:
 * `martin`, `clara m` and `directrice` all find Clara Martin, Directrice artistique.
 * Items of equal merit keep the order of their source.
 */
export function rankContextItems(
  items: ReadonlyArray<ContextItem>,
  query: string
): ContextItem[] {
  const folded = foldText(query).trim();
  const typed = wordsOf(query);
  if (!typed.length) return [...items];
  const scored: Array<{ item: ContextItem; score: number }> = [];
  for (const item of items) {
    const label = foldText(item.label);
    const own = wordsOf(item.label);
    const more = wordsOf(
      [item.detail, item.kind, ...(item.keywords ?? [])]
        .filter(Boolean)
        .join(' ')
    );
    const starts = (words: string[], token: string) =>
      words.some((word) => word.startsWith(token));
    let score = -1;
    if (label.startsWith(folded)) score = 0;
    else if (typed.every((token) => starts(own, token))) score = 1;
    // A role or a type is looked for with one word: a sentence that goes on after a name is not a search.
    else if (typed.length === 1 && starts(more, typed[0])) score = 2;
    else if (
      typed.length === 1 &&
      typed[0].length > 2 &&
      label.includes(typed[0])
    )
      score = 3;
    if (score >= 0) scored.push({ item, score });
  }
  return scored.sort((a, b) => a.score - b.score).map(({ item }) => item);
}

/** `@` and what follows it, when the caret is still in a mention. A name may hold spaces. */
export function findMention(
  text: string,
  caret: number
): { start: number; end: number; query: string } | null {
  const match = text
    .slice(0, caret)
    .match(
      /(?<![\p{L}\p{N}._%+-])@((?:[\p{L}\p{M}\p{N}_'’-]+ ?){0,4}[\p{L}\p{M}\p{N}_'’-]*)$/u
    );
  return match && match.index !== undefined
    ? { start: match.index, end: caret, query: match[1] }
    : null;
}
