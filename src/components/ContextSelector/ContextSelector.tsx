import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { View, type ViewProps } from 'app-studio';
import type { ContextItem } from '../ContextPicker';
import {
  closestEntity,
  entitiesInBox,
  findEntity,
  moveEntity,
  readEntity,
  ENTITY_ATTRIBUTE,
} from './ContextSelector.utils';

const DRAG_THRESHOLD = 6;
/** They have their own drag: an orbit, a brush, a camera. */
const OWN_DRAG = 'canvas,model-viewer,iframe,[data-studio-lasso="off"]';
const INTERACTIVE =
  'a[href],button,input,select,textarea,video,audio,[contenteditable="true"],[role="slider"],[role="button"]';

export interface ContextSelectorLabels {
  selected: (count: number) => string;
  picking: string;
}

const LABELS: ContextSelectorLabels = {
  selected: (count) =>
    count === 0
      ? 'No element selected'
      : count === 1
      ? '1 element selected'
      : `${count} elements selected`,
  picking: 'Click an element. Press Escape to leave.',
};

export interface ContextSelectorProps extends Omit<ViewProps, 'onChange'> {
  /** Ids of the selected entities, the last one chosen at the end. */
  value: ReadonlyArray<string>;
  onChange: (ids: string[], items: ContextItem[]) => void;
  /** Aiming: every click designates, buttons and fields included. */
  picking?: boolean;
  onPickingChange?: (picking: boolean) => void;
  /** An entity to show without selecting it, such as the one under the pointer in the `@` menu. */
  preview?: string | null;
  onHover?: (id: string | null) => void;
  /** Double click or Enter: write in it. */
  onEdit?: (id: string) => void;
  disabled?: boolean;
  /** Alt+I starts and stops aiming, from anywhere in the page. */
  shortcut?: boolean;
  /**
   * A drag takes what it touches. `marked`: only inside `data-studio-lasso`, and anywhere while aiming, for a page
   * where a drag also selects words.
   */
  marquee?: boolean | 'marked';
  labels?: Partial<ContextSelectorLabels>;
}

interface OutlineBox {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

type OutlineKind = 'selected' | 'hover' | 'preview';

/** White inside, dark outside: it reads on any picture, and adds no colour to it. */
const Outline: React.FC<{ box: OutlineBox; kind: OutlineKind }> = ({
  box,
  kind,
}) => (
  <div
    data-studio-outline={kind}
    style={{
      position: 'absolute',
      left: box.left - 3,
      top: box.top - 3,
      width: box.width + 6,
      height: box.height + 6,
      boxSizing: 'border-box',
      borderRadius: 7,
      pointerEvents: 'none',
      border: `${kind === 'hover' ? 1 : 2}px ${
        kind === 'preview' ? 'dashed' : 'solid'
      } var(--studio-selection, #fff)`,
      boxShadow: '0 0 0 1px rgba(0,0,0,.6), inset 0 0 0 1px rgba(0,0,0,.25)',
      opacity: kind === 'hover' ? 0.75 : 1,
    }}
  />
);

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Makes what it holds selectable. Anything inside with `data-studio-entity` is outlined on hover and
 * chosen with a click; Shift adds, a drag takes several, the arrows go to what holds, is held, or is beside.
 */
export const ContextSelector = React.forwardRef<
  HTMLElement,
  ContextSelectorProps
>(function ContextSelector(
  {
    value,
    onChange,
    picking = false,
    onPickingChange,
    preview = null,
    onHover,
    onEdit,
    disabled = false,
    shortcut = true,
    marquee = true,
    labels: given,
    children,
    style,
    ...props
  },
  forwarded
) {
  const labels = { ...LABELS, ...given };
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle(forwarded, () => rootRef.current!, []);
  const [hovered, setHovered] = useState<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const [boxes, setBoxes] = useState<Record<string, OutlineBox>>({});
  const [drag, setDrag] = useState<OutlineBox | null>(null);
  const start = useRef<{ x: number; y: number; lasso: boolean } | null>(null);
  const dragged = useRef<false | 'lasso' | 'other'>(false);

  const outlined = useMemo(() => {
    const shown: Array<[string, OutlineKind]> = value.map((id) => [
      id,
      'selected',
    ]);
    if (hovered && !value.includes(hovered)) shown.push([hovered, 'hover']);
    if (preview) shown.push([preview, 'preview']);
    return shown;
  }, [value, hovered, preview]);
  const tracked = [...new Set(outlined.map(([id]) => id))].join('\u0000');

  const relative = useCallback((rect: DOMRect, id = ''): OutlineBox => {
    const root = rootRef.current!;
    const own = root.getBoundingClientRect();
    return {
      id,
      left: rect.left - own.left - root.clientLeft + root.scrollLeft,
      top: rect.top - own.top - root.clientTop + root.scrollTop,
      width: rect.width,
      height: rect.height,
    };
  }, []);

  // The outlines follow what they surround: a title being typed, a panel that opens, a picture that loads.
  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !tracked) {
      setBoxes({});
      return;
    }
    const ids = tracked.split('\u0000');
    const measure = () => {
      const next: Record<string, OutlineBox> = {};
      for (const id of ids) {
        const element = findEntity(root, id);
        if (element) {
          next[id] = relative(element.getBoundingClientRect(), id);
        }
      }
      setBoxes((prev) =>
        JSON.stringify(prev) === JSON.stringify(next) ? prev : next
      );
    };
    measure();
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const resize =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    resize?.observe(root);
    const mutation =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver((records) => {
            const own = (node: Node) =>
              node instanceof Element && node.closest('[data-studio-overlay]');
            if (records.some((record) => !own(record.target))) later();
          });
    mutation?.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    window.addEventListener('scroll', later, true);
    window.addEventListener('resize', later);
    root.addEventListener('load', later, true);
    root.addEventListener('transitionend', later);
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      mutation?.disconnect();
      window.removeEventListener('scroll', later, true);
      window.removeEventListener('resize', later);
      root.removeEventListener('load', later, true);
      root.removeEventListener('transitionend', later);
    };
  }, [tracked, relative]);

  const select = useCallback(
    (ids: string[]) => {
      const root = rootRef.current;
      if (!root) return;
      onChange(
        ids,
        ids.flatMap((id) => {
          const element = findEntity(root, id);
          return element ? [readEntity(element)] : [];
        })
      );
    },
    [onChange]
  );

  const hover = useCallback(
    (id: string | null) => {
      if (hoveredRef.current === id) return;
      hoveredRef.current = id;
      setHovered(id);
      onHover?.(id);
    },
    [onHover]
  );

  useEffect(() => {
    if (!shortcut || disabled || !onPickingChange) return;
    const onKey = (event: KeyboardEvent) => {
      // `code`: on a Mac, Alt+I writes a dead key.
      if (event.altKey && event.code === 'KeyI' && !event.repeat) {
        event.preventDefault();
        onPickingChange(!picking);
      } else if (event.key === 'Escape' && picking && !event.defaultPrevented) {
        event.preventDefault();
        onPickingChange(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut, disabled, picking, onPickingChange]);

  const skips = (target: EventTarget | null) => {
    if (disabled || !(target instanceof Element)) return true;
    if (target.closest('[data-studio-ignore]')) return true;
    return !picking && Boolean(target.closest(INTERACTIVE));
  };

  const choose = (id: string | null, adding: boolean) => {
    if (!id) {
      if (!adding && value.length) select([]);
      return;
    }
    if (!adding) select([id]);
    else if (value.includes(id)) select(value.filter((entry) => entry !== id));
    else select([...value, id]);
  };

  return (
    <View
      ref={rootRef}
      position="relative"
      outline="none"
      _focusVisible={{ outline: '2px solid', outlineOffset: '2px' }}
      tabIndex={disabled ? undefined : 0}
      data-studio-selector={picking ? 'picking' : 'ready'}
      {...props}
      style={{ ...style, cursor: picking ? 'crosshair' : style?.cursor }}
      onPointerDown={(event: React.PointerEvent) => {
        props.onPointerDown?.(event as never);
        dragged.current = false;
        if (skips(event.target) || event.button !== 0) return;
        const target = event.target as Element;
        start.current = {
          x: event.clientX,
          y: event.clientY,
          lasso:
            event.pointerType !== 'touch' &&
            !target.closest(OWN_DRAG) &&
            (marquee === true ||
              (marquee === 'marked' &&
                (picking || Boolean(target.closest('[data-studio-lasso]'))))),
        };
        // Otherwise the page selects its words along the way.
        if (start.current.lasso) event.preventDefault();
      }}
      onPointerMove={(event: React.PointerEvent) => {
        props.onPointerMove?.(event as never);
        const root = rootRef.current;
        if (!root || skips(event.target)) {
          if (!start.current) hover(null);
          return;
        }
        const from = start.current;
        if (!from) {
          const element = closestEntity(event.target, root);
          hover(element && element.getAttribute(ENTITY_ATTRIBUTE));
          return;
        }
        const { clientX: x, clientY: y } = event;
        if (
          !dragged.current &&
          Math.hypot(x - from.x, y - from.y) < DRAG_THRESHOLD
        )
          return;
        if (!from.lasso) {
          dragged.current = 'other';
          return;
        }
        dragged.current = 'lasso';
        root.setPointerCapture?.(event.pointerId);
        hover(null);
        setDrag(
          relative(
            new DOMRect(
              Math.min(x, from.x),
              Math.min(y, from.y),
              Math.abs(x - from.x),
              Math.abs(y - from.y)
            )
          )
        );
      }}
      onPointerUp={(event: React.PointerEvent) => {
        props.onPointerUp?.(event as never);
        const from = start.current;
        start.current = null;
        if (dragged.current !== 'lasso' || !from) return;
        setDrag(null);
        const taken = entitiesInBox(rootRef.current!, {
          left: Math.min(event.clientX, from.x),
          top: Math.min(event.clientY, from.y),
          right: Math.max(event.clientX, from.x),
          bottom: Math.max(event.clientY, from.y),
        });
        select(event.shiftKey ? [...new Set([...value, ...taken])] : taken);
      }}
      onPointerCancel={(event: React.PointerEvent) => {
        props.onPointerCancel?.(event as never);
        start.current = null;
        dragged.current = false;
        setDrag(null);
      }}
      onPointerLeave={(event: React.PointerEvent) => {
        props.onPointerLeave?.(event as never);
        hover(null);
      }}
      onClickCapture={(event: React.MouseEvent) => {
        props.onClickCapture?.(event as never);
        if (dragged.current) {
          // The click that ends a drag is not one. Only ours is kept from the page.
          if (dragged.current === 'lasso') {
            event.stopPropagation();
            event.preventDefault();
          }
          dragged.current = false;
          return;
        }
        if (skips(event.target)) return;
        const element = closestEntity(event.target, rootRef.current!);
        if (picking) {
          event.stopPropagation();
          event.preventDefault();
        }
        choose(
          element && element.getAttribute(ENTITY_ATTRIBUTE),
          event.shiftKey || (picking && Boolean(element))
        );
        if (!picking) rootRef.current?.focus({ preventScroll: true });
      }}
      onDoubleClick={(event: React.MouseEvent) => {
        props.onDoubleClick?.(event as never);
        if (picking || skips(event.target)) return;
        const element = closestEntity(event.target, rootRef.current!);
        if (element) onEdit?.(element.getAttribute(ENTITY_ATTRIBUTE)!);
      }}
      onWheel={(event: React.WheelEvent) => {
        props.onWheel?.(event as never);
        if (disabled || !event.altKey || !value.length || !event.deltaY) return;
        const next = moveEntity(
          rootRef.current!,
          value[value.length - 1],
          event.deltaY < 0 ? 'parent' : 'child'
        );
        if (next) select([...value.slice(0, -1), next]);
      }}
      onKeyDown={(event: React.KeyboardEvent) => {
        props.onKeyDown?.(event as never);
        if (
          disabled ||
          event.defaultPrevented ||
          event.altKey ||
          event.metaKey ||
          event.ctrlKey ||
          (event.target !== rootRef.current &&
            (event.target as Element).closest(INTERACTIVE))
        )
          return;
        const last = value[value.length - 1];
        if (event.key === 'Escape' && value.length && !picking) {
          event.preventDefault();
          select([]);
          return;
        }
        if (event.key === 'Enter' && last && onEdit) {
          event.preventDefault();
          onEdit(last);
          return;
        }
        const direction = (
          {
            ArrowUp: 'parent',
            ArrowDown: 'child',
            ArrowRight: 'next',
            ArrowLeft: 'previous',
          } as const
        )[event.key as 'ArrowUp'];
        if (!direction) return;
        event.preventDefault();
        const next = moveEntity(rootRef.current!, last, direction);
        if (!next) return;
        select(event.shiftKey ? [...new Set([...value, next])] : [next]);
      }}
    >
      {children}
      <div
        data-studio-overlay=""
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 5,
        }}
      >
        {outlined.map(([id, kind]) =>
          boxes[id] ? (
            <Outline key={`${kind}-${id}`} box={boxes[id]} kind={kind} />
          ) : null
        )}
        {drag ? (
          <div
            data-studio-marquee=""
            style={{
              position: 'absolute',
              left: drag.left,
              top: drag.top,
              width: drag.width,
              height: drag.height,
              border: '1px solid var(--studio-selection, #fff)',
              boxShadow: '0 0 0 1px rgba(0,0,0,.55)',
              background: 'rgba(255,255,255,.14)',
              borderRadius: 3,
            }}
          />
        ) : null}
      </div>
      <span
        role="status"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clipPath: 'inset(50%)',
          whiteSpace: 'nowrap',
        }}
      >
        {picking ? labels.picking : labels.selected(value.length)}
      </span>
    </View>
  );
});

ContextSelector.displayName = 'ContextSelector';
