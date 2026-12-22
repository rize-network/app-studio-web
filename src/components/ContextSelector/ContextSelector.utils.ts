import type { ContextItem, ContextSource } from '../ContextPicker';

/** What an app puts on each thing a person can point at. Works on HTML and on SVG. */
export const ENTITY_ATTRIBUTE = 'data-studio-entity';
const SELECTOR = `[${ENTITY_ATTRIBUTE}]`;

export interface EntityProps {
  id: string;
  label: string;
  kind?: string;
  detail?: string;
  mono?: string;
}

/** The attributes of an entity: `<g {...entityProps({ id: 'title', label: 'Titre' })}>`. */
export const entityProps = ({
  id,
  label,
  kind = 'element',
  detail,
  mono,
}: EntityProps) => ({
  [ENTITY_ATTRIBUTE]: id,
  'data-studio-kind': kind,
  'data-studio-label': label,
  ...(detail ? { 'data-studio-detail': detail } : {}),
  ...(mono ? { 'data-studio-mono': mono } : {}),
});

export function readEntity(element: Element): ContextItem {
  const id = element.getAttribute(ENTITY_ATTRIBUTE) ?? '';
  const label =
    element.getAttribute('data-studio-label') ||
    element.getAttribute('aria-label') ||
    element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 40) ||
    id;
  return {
    id,
    label,
    kind: element.getAttribute('data-studio-kind') || 'element',
    detail: element.getAttribute('data-studio-detail') || undefined,
    mono: element.getAttribute('data-studio-mono') || undefined,
  };
}

export const entityElements = (root: ParentNode): Element[] =>
  Array.from(root.querySelectorAll(SELECTOR));

export const findEntity = (root: ParentNode, id: string): Element | null =>
  entityElements(root).find(
    (element) => element.getAttribute(ENTITY_ATTRIBUTE) === id
  ) ?? null;

export const closestEntity = (
  target: EventTarget | null,
  root: Element
): Element | null => {
  const found =
    target && 'closest' in target
      ? (target as Element).closest(SELECTOR)
      : null;
  return found && root.contains(found) ? found : null;
};

const idOf = (element: Element) => element.getAttribute(ENTITY_ATTRIBUTE)!;

/** From one entity to the next: to what holds it, what it holds, or what is beside it. */
export function moveEntity(
  root: Element,
  id: string | undefined,
  direction: 'parent' | 'child' | 'next' | 'previous'
): string | null {
  const all = entityElements(root);
  if (!all.length) return null;
  const from = id === undefined ? null : findEntity(root, id);
  if (!from) return idOf(all[0]);
  const holder = (element: Element) =>
    closestEntity(element.parentElement, root);
  if (direction === 'parent') {
    const parent = holder(from);
    return parent && idOf(parent);
  }
  if (direction === 'child') {
    const child = all.find((element) => holder(element) === from);
    return child ? idOf(child) : null;
  }
  const beside = all.filter((element) => holder(element) === holder(from));
  const step = direction === 'next' ? 1 : -1;
  const at = beside.indexOf(from);
  return idOf(beside[(at + step + beside.length) % beside.length]);
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const gap = (a: Box, b: Box) =>
  Math.hypot(
    Math.max(0, a.left - b.right, b.left - a.right),
    Math.max(0, a.top - b.bottom, b.top - a.bottom)
  );

const around = (outer: Box, inner: Box) =>
  outer.left <= inner.left &&
  outer.top <= inner.top &&
  outer.right >= inner.right &&
  outer.bottom >= inner.bottom;

/**
 * What a selection rectangle takes: what it touches, but neither the backdrop it is drawn on nor the holder of
 * something it already takes. A drawing has no holders, only things in front of others: there, the one behind is left.
 */
export function entitiesInBox(root: Element, box: Box): string[] {
  const touched = entityElements(root)
    .map((element) => ({ element, own: element.getBoundingClientRect() }))
    .filter(
      ({ own }) =>
        (own.width || own.height) && !around(own, box) && gap(own, box) === 0
    );
  return touched
    .filter(
      ({ element, own }) =>
        !touched.some(
          (other) =>
            other.element !== element &&
            (element.contains(other.element) ||
              (!around(box, own) && around(own, other.own)))
        )
    )
    .map(({ element }) => idOf(element));
}

/** Distance under which two things are said to be side by side, in pixels. */
const BESIDE = 48;

/** The entities a person sees now, those closest to the selection first. */
export function visibleEntities(
  root: Element,
  near: ReadonlyArray<string> = [],
  beside: (label: string) => string = (label) => `next to ${label}`
): ContextItem[] {
  const view = root.ownerDocument.defaultView;
  const screen: Box = {
    left: 0,
    top: 0,
    right: view?.innerWidth ?? 0,
    bottom: view?.innerHeight ?? 0,
  };
  const all = entityElements(root)
    .map((element) => ({ element, box: element.getBoundingClientRect() }))
    .filter(({ box }) => (box.width || box.height) && gap(box, screen) === 0);
  const from = all.filter(({ element }) => near.includes(idOf(element)));
  const reference = from[from.length - 1];
  const area = ({ box }: { box: DOMRect }) => box.width * box.height;
  return all
    .map((entry) => ({
      ...entry,
      distance: !reference
        ? 0
        : entry.element !== reference.element &&
          (entry.element.contains(reference.element) ||
            around(entry.box, reference.box))
        ? Infinity // what holds the selection, or lies behind it, is always at distance zero: it comes last
        : gap(entry.box, reference.box),
    }))
    .sort((a, b) =>
      a.distance === b.distance ? area(a) - area(b) : a.distance - b.distance
    )
    .map(({ element, distance }) => {
      const item = readEntity(element);
      if (!reference || element === reference.element || distance > BESIDE)
        return item;
      const place = beside(readEntity(reference.element).label);
      return {
        ...item,
        detail: item.detail ? `${item.detail} · ${place}` : place,
      };
    });
}

/** What is on screen, as a source of the `@` menu. */
export const createScreenSource = ({
  root,
  near,
  id = 'screen',
  label = 'On screen',
  limit = 5,
  beside,
}: {
  root: () => Element | null | undefined;
  near?: () => ReadonlyArray<string>;
  id?: string;
  label?: string;
  limit?: number;
  /** What to say of an item next to the selected one. */
  beside?: (label: string) => string;
}): ContextSource => ({
  id,
  label,
  limit,
  items: () => {
    const element = root();
    return element ? visibleEntities(element, near?.(), beside) : [];
  },
});
