import { useEffect, useMemo, useRef, useState } from 'react';
import {
  contextKey,
  type ContextGroup,
  type ContextItem,
  type ContextSource,
} from './ContextPicker.type';
import { rankContextItems } from './ContextPicker.utils';

const FILTERED_LIMIT = 50;
const SEARCH_DELAY = 140;

export interface ContextOptions {
  groups: ReadonlyArray<ContextGroup>;
  /** Every item shown, in the order of the arrow keys. */
  items: ReadonlyArray<ContextItem>;
  loading: boolean;
  /** Sources that could not answer. */
  failed: ReadonlyArray<string>;
}

/** What the menu shows for a query: the sources on this page at once, those of a server as they answer. */
export function useContextOptions({
  sources,
  query,
  open,
  filter = null,
  exclude,
}: {
  sources: ReadonlyArray<ContextSource>;
  query: string;
  open: boolean;
  /** Only this source. */
  filter?: string | null;
  /** Already chosen: not offered again. */
  exclude?: ReadonlyArray<ContextItem>;
}): ContextOptions {
  const [remote, setRemote] = useState<
    Record<string, { query: string; items: ReadonlyArray<ContextItem> }>
  >({});
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set());
  const [failed, setFailed] = useState<ReadonlyArray<string>>([]);
  const latest = useRef(sources);
  latest.current = sources;
  const searched = sources
    .filter((source) => source.search && (!filter || source.id === filter))
    .map((source) => source.id)
    .join('\u0000');

  // Read once per opening: the list must not move under the arrow keys.
  const local = useMemo(() => {
    const read: Record<string, ReadonlyArray<ContextItem>> = {};
    if (!open) return read;
    for (const source of sources) {
      if (!source.items) continue;
      read[source.id] =
        typeof source.items === 'function' ? source.items() : source.items;
    }
    return read;
  }, [open, sources]);

  useEffect(() => {
    if (!open || !searched) {
      setPending(new Set());
      return;
    }
    const controller = new AbortController();
    const ids = searched.split('\u0000');
    const timer = setTimeout(
      () => {
        setPending(new Set(ids));
        setFailed([]);
        for (const id of ids) {
          const source = latest.current.find((entry) => entry.id === id);
          if (!source?.search) continue;
          Promise.resolve()
            .then(() =>
              source.search!(query, {
                signal: controller.signal,
                limit: filter ? FILTERED_LIMIT : source.limit ?? 6,
              })
            )
            .then(
              (items) => {
                if (controller.signal.aborted) return;
                setRemote((prev) => ({ ...prev, [id]: { query, items } }));
              },
              () => {
                if (!controller.signal.aborted) {
                  setFailed((prev) => [...prev, source.label]);
                }
              }
            )
            .finally(() => {
              if (controller.signal.aborted) return;
              setPending((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
              });
            });
        }
      },
      query ? SEARCH_DELAY : 0
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, searched, query, filter]);

  const groups = useMemo(() => {
    if (!open) return [];
    const seen = new Set((exclude ?? []).map(contextKey));
    return sources.flatMap((source): ContextGroup[] => {
      if (filter && source.id !== filter) return [];
      const answer = remote[source.id];
      const found = [
        ...rankContextItems(local[source.id] ?? [], query),
        // An answer to an older query still helps while the new one comes, if it matches.
        ...(answer
          ? answer.query === query
            ? answer.items
            : rankContextItems(answer.items, query)
          : []),
      ].filter((item) => {
        const key = contextKey(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      const items = found.slice(0, filter ? FILTERED_LIMIT : source.limit ?? 6);
      return items.length
        ? [{ id: source.id, label: source.label, items }]
        : [];
    });
  }, [open, sources, filter, remote, local, query, exclude]);

  return {
    groups,
    items: useMemo(() => groups.flatMap((group) => group.items), [groups]),
    loading: pending.size > 0,
    failed,
  };
}
