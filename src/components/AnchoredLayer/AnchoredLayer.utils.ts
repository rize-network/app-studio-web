export type AnchoredSide = 'top' | 'bottom' | 'left' | 'right';
export type AnchoredAlign = 'start' | 'center' | 'end';
/** Where to go when there is no room on the asked side: across the anchor only, or on any side of it. */
export type AnchoredFlip = 'opposite' | 'any';

export interface AnchorRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Anything with a position: a DOM element, a caret range, a projected 3D point. */
export interface VirtualAnchor {
  getBoundingClientRect: () => AnchorRect | null;
}

export type LayerAnchor =
  | Element
  | VirtualAnchor
  | { readonly current: Element | null }
  | null
  | undefined;

export interface AnchoredPosition {
  top: number;
  left: number;
  side: AnchoredSide;
  maxHeight: number;
}

const OPPOSITE: Record<AnchoredSide, AnchoredSide> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, Math.max(min, max)));

/** Under this height, a list that scrolls cannot be read. */
const SMALLEST = 96;

/** What is left of `rect` inside `limits`. */
export function visiblePart(rect: AnchorRect, limits: AnchorRect): AnchorRect {
  const top = Math.max(rect.top, limits.top);
  const left = Math.max(rect.left, limits.left);
  return {
    top,
    left,
    width: Math.min(rect.left + rect.width, limits.left + limits.width) - left,
    height: Math.min(rect.top + rect.height, limits.top + limits.height) - top,
  };
}

/** Where the layer goes: on the asked side when it fits, else on the roomier one, always inside the viewport. */
export function computeAnchoredPosition({
  anchor,
  layer,
  viewport,
  side = 'bottom',
  align = 'start',
  offset = 8,
  margin = 8,
  flip = 'opposite',
}: {
  anchor: AnchorRect;
  layer: { width: number; height: number };
  viewport: AnchorRect;
  side?: AnchoredSide;
  align?: AnchoredAlign;
  offset?: number;
  margin?: number;
  flip?: AnchoredFlip;
}): AnchoredPosition {
  const right = viewport.left + viewport.width;
  const bottom = viewport.top + viewport.height;
  const room: Record<AnchoredSide, number> = {
    top: anchor.top - viewport.top - offset - margin,
    bottom: bottom - (anchor.top + anchor.height) - offset - margin,
    left: anchor.left - viewport.left - offset - margin,
    right: right - (anchor.left + anchor.width) - offset - margin,
  };
  // Something tall, such as a person standing in a scene, leaves its room on its sides.
  const beyond = Math.max(room[side], room[OPPOSITE[side]]);
  const sideways =
    flip === 'any' &&
    (side === 'top' || side === 'bottom') &&
    beyond < layer.height
      ? (['right', 'left'] as const).find((next) => room[next] >= layer.width)
      : undefined;
  if (sideways) {
    return computeAnchoredPosition({
      anchor,
      layer,
      viewport,
      side: sideways,
      align,
      offset,
      margin,
    });
  }
  const vertical = side === 'top' || side === 'bottom';
  const needed = vertical ? layer.height : layer.width;
  const other = OPPOSITE[side];
  const roomier =
    room[side] >= needed || room[side] >= room[other] ? side : other;

  // A layer taller than the room it gets scrolls; it never leaves the screen. When the anchor
  // leaves no room at all, because it fills the screen, the layer goes over it.
  const beside = vertical && room[roomier] >= Math.min(needed, SMALLEST);
  const chosen = vertical && !beside ? side : roomier;
  const maxHeight = Math.max(
    0,
    beside ? room[chosen] : viewport.height - margin * 2
  );
  const height = Math.min(layer.height, maxHeight);

  const along = (start: number, size: number, own: number) =>
    align === 'start'
      ? start
      : align === 'end'
      ? start + size - own
      : start + size / 2 - own / 2;

  const top = vertical
    ? chosen === 'top'
      ? anchor.top - offset - height
      : anchor.top + anchor.height + offset
    : along(anchor.top, anchor.height, height);
  const left = vertical
    ? along(anchor.left, anchor.width, layer.width)
    : chosen === 'left'
    ? anchor.left - offset - layer.width
    : anchor.left + anchor.width + offset;

  return {
    top: clamp(top, viewport.top + margin, bottom - height - margin),
    left: clamp(left, viewport.left + margin, right - layer.width - margin),
    side: chosen,
    maxHeight,
  };
}

export function anchorElement(anchor: LayerAnchor): Element | null {
  if (!anchor) return null;
  if ('current' in anchor) return anchor.current;
  return 'ownerDocument' in anchor ? anchor : null;
}

/** The rectangle as seen by the top page: an element of a same-origin iframe is shifted and scaled with its frame. */
export function anchorRect(anchor: LayerAnchor): AnchorRect | null {
  if (!anchor) return null;
  const element = anchorElement(anchor);
  if (!element) {
    return 'getBoundingClientRect' in anchor
      ? anchor.getBoundingClientRect()
      : null;
  }
  if (!element.isConnected) return null;
  const own = element.getBoundingClientRect();
  let rect: AnchorRect = {
    top: own.top,
    left: own.left,
    width: own.width,
    height: own.height,
  };
  let frame = element.ownerDocument.defaultView?.frameElement as
    | HTMLElement
    | null
    | undefined;
  while (frame) {
    const box = frame.getBoundingClientRect();
    const scale = frame.offsetWidth ? box.width / frame.offsetWidth : 1;
    rect = {
      top: box.top + (frame.clientTop + rect.top) * scale,
      left: box.left + (frame.clientLeft + rect.left) * scale,
      width: rect.width * scale,
      height: rect.height * scale,
    };
    frame = frame.ownerDocument.defaultView?.frameElement as HTMLElement | null;
  }
  return rect;
}
