export interface DiffPart {
  type: 'same' | 'added' | 'removed';
  text: string;
}

/** Above this many comparisons, a text is shown as replaced whole: a page must not freeze to underline words. */
const MAX_CELLS = 4_000_000;

const tokenize = (text: string): string[] =>
  text.match(/\s+|[\p{L}\p{M}\p{N}'’]+|[^\s\p{L}\p{M}\p{N}]/gu) ?? [];

/** What changes from one text to the other, word by word. The `same` and `added` parts together are `after`. */
export function diffWords(before: string, after: string): DiffPart[] {
  const parts: DiffPart[] = [];
  const push = (type: DiffPart['type'], text: string) => {
    if (!text) return;
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += text;
    else parts.push({ type, text });
  };
  const a = tokenize(before);
  const b = tokenize(after);
  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head += 1;
  let tail = 0;
  while (
    tail < a.length - head &&
    tail < b.length - head &&
    a[a.length - 1 - tail] === b[b.length - 1 - tail]
  )
    tail += 1;
  push('same', a.slice(0, head).join(''));
  const x = a.slice(head, a.length - tail);
  const y = b.slice(head, b.length - tail);

  if (x.length * y.length > MAX_CELLS) {
    push('removed', x.join(''));
    push('added', y.join(''));
  } else {
    const width = y.length + 1;
    const longest = new Uint32Array((x.length + 1) * width);
    for (let i = x.length - 1; i >= 0; i--) {
      for (let j = y.length - 1; j >= 0; j--) {
        longest[i * width + j] =
          x[i] === y[j]
            ? longest[(i + 1) * width + j + 1] + 1
            : Math.max(
                longest[(i + 1) * width + j],
                longest[i * width + j + 1]
              );
      }
    }
    let i = 0;
    let j = 0;
    while (i < x.length || j < y.length) {
      if (i < x.length && j < y.length && x[i] === y[j]) {
        push('same', x[i]);
        i += 1;
        j += 1;
      } else if (
        j >= y.length ||
        (i < x.length &&
          longest[(i + 1) * width + j] >= longest[i * width + j + 1])
      ) {
        push('removed', x[i]);
        i += 1;
      } else {
        push('added', y[j]);
        j += 1;
      }
    }
  }
  push('same', a.slice(a.length - tail).join(''));
  return joinShortGaps(parts);
}

/** `one ~~two~~ __deux__ ~~three~~ __trois__` reads better as one change than as two around a space. */
function joinShortGaps(parts: DiffPart[]): DiffPart[] {
  const joined: DiffPart[] = [];
  let removed = '';
  let added = '';
  const flush = () => {
    if (removed) joined.push({ type: 'removed', text: removed });
    if (added) joined.push({ type: 'added', text: added });
    removed = '';
    added = '';
  };
  parts.forEach((part, index) => {
    if (part.type === 'removed') removed += part.text;
    else if (part.type === 'added') added += part.text;
    else if (
      /^\s+$/.test(part.text) &&
      removed &&
      added &&
      index < parts.length - 1
    ) {
      removed += part.text;
      added += part.text;
    } else {
      flush();
      joined.push(part);
    }
  });
  flush();
  return joined;
}
