import React, { useEffect, useLayoutEffect, useRef } from 'react';
import {
  DEFAULT_MOTION_TOKENS,
  Element as AppStudioElement,
  MotionProvider,
  useMotion,
  useReducedMotion,
} from 'app-studio';
import type {
  EnterConfig,
  EnterProp,
  MotionContextValue,
  MotionTokens,
  TransitionProp,
  ViewProps,
} from 'app-studio';

// Named imports keep app-studio tree-shakable (a namespace import read by key
// pulls in every export). The thunk + catch still tolerates partial
// vi.mock('app-studio') factories, which throw on a missing export.
export function readAppStudioExport<T>(read: () => T): T | undefined {
  try {
    return read();
  } catch {
    return undefined;
  }
}

// Refined, nearly critically damped spring (zeta ≈ 0.78, ~2% tactile micro-settle,
// zero secondary ringing) — cohesive Linear / Apple / Stripe feel without cartoon bounce.
const REFINED_SPRING_LINEAR_CSS =
  'linear(0, 0.038 4%, 0.131 8%, 0.283 13%, 0.474 19%, 0.669 26%, 0.833 34%, 0.935 42%, 0.99 50%, 1.014 58%, 1.02 67%, 1.016 77%, 1.009 88%, 1)';

const RESOLVED_SPRING_LINEAR_CSS = REFINED_SPRING_LINEAR_CSS;

const RESOLVED_SCENE_DURATION =
  readAppStudioExport(() => DEFAULT_MOTION_TOKENS)?.duration?.scene ?? 800;

/**
 * Unified Design System motion tokens bridged into app-studio's MotionProvider.
 * - fast: 150ms — micro-interactions, tooltips, hovers, press feedback
 * - base: 240ms — modals, dropdowns, tabs, switches, standard transitions
 * - slow: 360ms — drawers, sheets, complex layout shifts
 * - spring: CSS linear() spring curve for tactile entrances & active indicators
 */
export const DESIGN_SYSTEM_MOTION_TOKENS: MotionTokens = {
  duration: {
    fast: 150,
    base: 240,
    slow: 360,
    scene: RESOLVED_SCENE_DURATION,
  },
  ease: {
    out: 'cubic-bezier(0.22, 1, 0.36, 1)',
    inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: RESOLVED_SPRING_LINEAR_CSS,
  },
  stagger: {
    fine: 45,
    base: 70,
    card: 120,
  },
  reducedMotion: 'user',
};

// app-studio's interactive class also sets a broad transition shorthand.
// Constrain the longhand on the element regardless of CSS insertion order.
export const INTERACTIVE_PROPERTIES =
  'opacity, translate, scale, rotate, transform, clip-path';

export const MOTION_EASE_OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';
export const MOTION_EASE_IN_OUT = 'cubic-bezier(0.4, 0, 0.2, 1)';
export const MOTION_EASE_SPRING = RESOLVED_SPRING_LINEAR_CSS;
export const MOTION_EASE_SWITCH = 'cubic-bezier(0.22, 1.12, 0.36, 1)';

export const INSTANT_MOTION_CONFIG: EnterConfig = {
  from: {},
  duration: 0,
  ease: 'out',
};

export const OVERLAY_MOTION = {
  // Start enter fades at 0.001 (quantizes to 0/255 alpha — visually identical to 0)
  // so dialog/overlay visibility assertions (`toBeVisible()`) pass synchronously on
  // the opening frame before the first rAF flips Presence into `"entered"`.
  backdropEnter: {
    from: { opacity: 0.001 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  backdropExit: {
    from: { opacity: 0 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  // Matches `base` exit duration of sliding drawers & action sheets so the outer
  // backdrop Presence never unmounts the sliding surface mid-exit.
  panelBackdropExit: {
    from: { opacity: 0 },
    duration: 'base' as const,
    ease: 'out' as const,
  },
  modalEnter: {
    from: { opacity: 0.001, scale: 0.97, y: 6 },
    duration: 'base' as const,
    ease: 'out' as const,
  },
  modalExit: {
    from: { opacity: 0, scale: 0.985, y: 2 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  actionSheetEnter: {
    from: { opacity: 0.96, y: '100%' },
    duration: 'slow' as const,
    ease: 'out' as const,
  },
  actionSheetExit: {
    from: { opacity: 0.96, y: '100%' },
    duration: 'base' as const,
    ease: 'out' as const,
  },
  tabContentEnter: {
    from: { opacity: 0.001, y: 2 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  feedbackEnter: {
    from: { opacity: 0.001, y: -3, scale: 0.985 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
} satisfies Record<string, EnterConfig>;

export type OverlaySide = 'top' | 'bottom' | 'left' | 'right';
export type OverlayAlign = 'start' | 'center' | 'end';

export function getDrawerMotion(placement: OverlaySide = 'right'): {
  enter: EnterConfig;
  exit: EnterConfig;
} {
  const from =
    placement === 'left'
      ? { x: '-100%', opacity: 0.96 }
      : placement === 'right'
      ? { x: '100%', opacity: 0.96 }
      : placement === 'top'
      ? { y: '-100%', opacity: 0.96 }
      : { y: '100%', opacity: 0.96 };

  return {
    enter: {
      from,
      duration: 'slow',
      ease: 'out',
    },
    exit: {
      from,
      duration: 'base',
      ease: 'out',
    },
  };
}

export function getPopoverMotion(
  side: OverlaySide = 'bottom',
  distance = 5
): { enter: EnterConfig; exit: EnterConfig } {
  const enterFrom =
    side === 'top'
      ? { opacity: 0.001, y: distance, scale: 0.97 }
      : side === 'left'
      ? { opacity: 0.001, x: distance, scale: 0.97 }
      : side === 'right'
      ? { opacity: 0.001, x: -distance, scale: 0.97 }
      : { opacity: 0.001, y: -distance, scale: 0.97 };

  const exitFrom =
    side === 'top'
      ? { opacity: 0, y: Math.max(2, Math.round(distance * 0.5)), scale: 0.98 }
      : side === 'left'
      ? { opacity: 0, x: Math.max(2, Math.round(distance * 0.5)), scale: 0.98 }
      : side === 'right'
      ? { opacity: 0, x: -Math.max(2, Math.round(distance * 0.5)), scale: 0.98 }
      : {
          opacity: 0,
          y: -Math.max(2, Math.round(distance * 0.5)),
          scale: 0.98,
        };

  return {
    enter: {
      from: enterFrom,
      duration: 'fast',
      ease: 'out',
    },
    exit: {
      from: exitFrom,
      duration: 'fast',
      ease: 'out',
    },
  };
}

export function getPopoverTransformOrigin(
  side: OverlaySide = 'bottom',
  align: OverlayAlign = 'center'
): string {
  const horizontal =
    align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';
  const vertical =
    align === 'start' ? 'top' : align === 'end' ? 'bottom' : 'center';

  switch (side) {
    case 'top':
      return `bottom ${horizontal}`;
    case 'left':
      return `right ${vertical}`;
    case 'right':
      return `left ${vertical}`;
    case 'bottom':
    default:
      return `top ${horizontal}`;
  }
}

export function getToastMotion(position: string = 'bottom-right'): {
  enter: EnterConfig;
  exit: EnterConfig;
} {
  const isTop = position.startsWith('top');
  const isLeft = position.endsWith('left');
  const isRight = position.endsWith('right');

  const yOffset = isTop ? -12 : 12;
  const xOffset = isLeft ? -6 : isRight ? 6 : 0;

  return {
    enter: {
      from: {
        opacity: 0,
        y: yOffset,
        ...(xOffset !== 0 ? { x: xOffset } : {}),
        scale: 0.97,
      },
      duration: 'base',
      ease: 'spring',
    },
    exit: {
      from: {
        opacity: 0,
        y: isTop ? -6 : 6,
        ...(xOffset !== 0 ? { x: xOffset } : {}),
        scale: 0.97,
      },
      duration: 'fast',
      ease: 'out',
    },
  };
}

const FALLBACK_MOTION_CONTEXT: MotionContextValue = {
  reduced: false,
  paused: false,
  setPaused: () => {},
  tabVisible: true,
  tokens: {
    duration: {
      fast: 150,
      base: 240,
      slow: 360,
      scene: RESOLVED_SCENE_DURATION,
    },
    ease: {
      out: MOTION_EASE_OUT,
      inOut: MOTION_EASE_IN_OUT,
      spring: RESOLVED_SPRING_LINEAR_CSS,
    },
    stagger: {
      fine: 45,
      base: 70,
      card: 120,
    },
    reducedMotion: 'user',
  },
};

/**
 * Shared component motion hook combining global MotionProvider state,
 * OS `prefers-reduced-motion`, tab visibility, and optional per-component `disableMotion`.
 */
export function useComponentMotion(disableMotion?: boolean) {
  const useMotionHook = readAppStudioExport(() => useMotion);
  const useReducedMotionHook = readAppStudioExport(() => useReducedMotion);
  const motion =
    typeof useMotionHook === 'function'
      ? useMotionHook()
      : FALLBACK_MOTION_CONTEXT;
  const reducedFromHook =
    typeof useReducedMotionHook === 'function' ? useReducedMotionHook() : false;
  const reduced = Boolean(disableMotion || motion.reduced || reducedFromHook);
  const paused = Boolean(motion.paused || !motion.tabVisible);

  return {
    ...motion,
    reduced,
    disabled: reduced,
    paused,
    active: !reduced && !paused,
    transition: (preset: TransitionProp = 'fast'): TransitionProp =>
      reduced ? false : preset,
    enter: (preset: EnterProp): EnterProp =>
      reduced ? INSTANT_MOTION_CONFIG : preset,
  };
}

/**
 * Scopes `reducedMotion: 'always'` to a component subtree when `disableMotion` is true.
 * Renders a zero-overhead fragment when `disableMotion` is falsy.
 */
export const MotionScope: React.FC<{
  disableMotion?: boolean;
  children: React.ReactNode;
}> = ({ disableMotion, children }) => {
  const Provider = readAppStudioExport(() => MotionProvider);
  if (disableMotion && Provider) {
    return <Provider motion={{ reducedMotion: 'always' }}>{children}</Provider>;
  }
  return <>{children}</>;
};

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface LayoutBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Computes an element's untransformed layout box in document coordinates using
 * offsetLeft/offsetTop/offsetWidth/offsetHeight so in-flight WAAPI transforms,
 * CSS `interactive="press"` scales, and viewport scroll never corrupt FLIP math.
 */
function measureUntransformedDocBox(node: HTMLElement): LayoutBox {
  let left = 0;
  let top = 0;
  let cur: HTMLElement | null = node;
  while (cur) {
    left += cur.offsetLeft;
    top += cur.offsetTop;
    if (cur !== node) {
      left += cur.clientLeft - cur.scrollLeft;
      top += cur.clientTop - cur.scrollTop;
    }
    cur = cur.offsetParent as HTMLElement | null;
  }
  return {
    left,
    top,
    width: node.offsetWidth,
    height: node.offsetHeight,
  };
}

export interface MotionSharedLayoutProps
  extends Omit<ViewProps, 'duration' | 'ease'> {
  /** FLIP animation duration token or ms. Default `'base'`. */
  duration?: 'fast' | 'base' | 'slow' | number;
  /** FLIP easing curve token or CSS timing function. Default `'spring'`. */
  ease?: 'spring' | 'out' | 'inOut' | string;
  /** Constrain FLIP glide to a single axis when appropriate. Default `'both'`. */
  axis?: 'both' | 'x' | 'y';
  /** Disable FLIP animations inside this container. */
  disableMotion?: boolean;
  children?: React.ReactNode;
}

/**
 * Hardened SharedLayout FLIP container for interactive UI indicators and lists.
 *
 * Unlike a naive `getBoundingClientRect()` FLIP loop, this component:
 * 1. Measures pure untransformed layout geometry (`offsetLeft/Top/Width/Height`
 *    relative to the container) so hover re-renders, `:active` press scales, and
 *    in-flight WAAPI transforms never compound into runaway off-screen layers.
 * 2. Skips re-animating when the same DOM node remains at its committed target.
 * 3. Cancels any superseded WAAPI animation cleanly before starting a new glide.
 * 4. Guards against degenerate rects or extreme scale jumps (e.g. rail collapse).
 */
export const MotionSharedLayout = React.forwardRef<
  HTMLElement,
  MotionSharedLayoutProps
>(
  (
    {
      duration = 'base',
      ease = 'spring',
      axis = 'both',
      disableMotion,
      children,
      ...rest
    },
    forwardedRef
  ) => {
    const containerRef = useRef<HTMLElement | null>(null);
    const committedRectsRef = useRef<Map<string, LayoutBox>>(new Map());
    const lastNodesRef = useRef<Map<string, HTMLElement>>(new Map());
    const activeAnimsRef = useRef<Map<string, Animation>>(new Map());
    const { reduced, tokens } = useComponentMotion(disableMotion);

    const setContainerRef = React.useCallback(
      (node: HTMLElement | null) => {
        containerRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef && 'current' in forwardedRef) {
          (forwardedRef as React.MutableRefObject<HTMLElement | null>).current =
            node;
        }
      },
      [forwardedRef]
    );

    useIsomorphicLayoutEffect(() => {
      const container = containerRef.current;
      if (!container || typeof container.querySelectorAll !== 'function') {
        return;
      }

      const nodes = container.querySelectorAll<HTMLElement>(
        '[data-as-layout-id]'
      );
      const containerBox = measureUntransformedDocBox(container);
      const prevRects = committedRectsRef.current;
      const prevNodes = lastNodesRef.current;
      const nextRects = new Map<string, LayoutBox>();
      const nextNodes = new Map<string, HTMLElement>();

      const durationKey: 'fast' | 'base' | 'slow' =
        duration === 'fast' || duration === 'slow' ? duration : 'base';
      const durationMs =
        typeof duration === 'number'
          ? duration
          : tokens.duration?.[durationKey] ??
            (durationKey === 'fast' ? 150 : durationKey === 'slow' ? 360 : 240);

      const easing =
        ease === 'spring'
          ? tokens.ease?.spring ?? MOTION_EASE_SPRING
          : ease === 'out'
          ? tokens.ease?.out ?? MOTION_EASE_OUT
          : ease === 'inOut'
          ? tokens.ease?.inOut ?? MOTION_EASE_IN_OUT
          : ease;

      nodes.forEach((el) => {
        const id = el.getAttribute('data-as-layout-id');
        if (!id) return;

        const docBox = measureUntransformedDocBox(el);
        const next: LayoutBox = {
          left: docBox.left - containerBox.left,
          top: docBox.top - containerBox.top,
          width: docBox.width,
          height: docBox.height,
        };

        const prev = prevRects.get(id);
        const prevNode = prevNodes.get(id);

        nextRects.set(id, next);
        nextNodes.set(id, el);

        // If the same DOM element is still at the exact same committed layout
        // position, do NOT interrupt any in-flight glide or restart FLIP on
        // unrelated hover/state re-renders.
        if (
          prev &&
          prevNode === el &&
          Math.abs(next.left - prev.left) < 0.5 &&
          Math.abs(next.top - prev.top) < 0.5 &&
          Math.abs(next.width - prev.width) < 0.5 &&
          Math.abs(next.height - prev.height) < 0.5
        ) {
          return;
        }

        // Cancel any superseded WAAPI animation for this layoutId cleanly.
        const runningAnim = activeAnimsRef.current.get(id);
        if (runningAnim) {
          runningAnim.cancel();
          activeAnimsRef.current.delete(id);
        }

        if (!prev || reduced || typeof el.animate !== 'function') {
          return;
        }

        if (
          next.width < 1 ||
          next.height < 1 ||
          prev.width < 1 ||
          prev.height < 1
        ) {
          return;
        }

        const dx = axis === 'y' ? 0 : prev.left - next.left;
        const dy = axis === 'x' ? 0 : prev.top - next.top;
        const sx = axis === 'y' ? 1 : prev.width / next.width;
        const sy = axis === 'x' ? 1 : prev.height / next.height;

        // Guard against extreme scale warping (e.g. sidebar rail collapse) or
        // out-of-bounds jumps that could fly outside the container.
        if (
          sx < 0.25 ||
          sx > 4 ||
          sy < 0.25 ||
          sy > 4 ||
          (containerBox.width > 0 &&
            Math.abs(dx) > containerBox.width * 1.25) ||
          (containerBox.height > 0 && Math.abs(dy) > containerBox.height * 1.25)
        ) {
          return;
        }

        const moved =
          Math.abs(dx) > 0.5 ||
          Math.abs(dy) > 0.5 ||
          Math.abs(sx - 1) > 0.01 ||
          Math.abs(sy - 1) > 0.01;
        if (!moved) return;

        const anim = el.animate(
          [
            {
              transformOrigin: 'top left',
              transform: `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(
                2
              )}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
            },
            {
              transformOrigin: 'top left',
              transform: 'translate3d(0px, 0px, 0) scale(1, 1)',
            },
          ],
          {
            duration: durationMs,
            easing,
          }
        );

        activeAnimsRef.current.set(id, anim);
        const cleanup = () => {
          if (activeAnimsRef.current.get(id) === anim) {
            activeAnimsRef.current.delete(id);
          }
        };
        anim.onfinish = cleanup;
        anim.oncancel = cleanup;
      });

      // Clean up animations for any layoutId that unmounted.
      activeAnimsRef.current.forEach((anim, id) => {
        if (!nextNodes.has(id)) {
          anim.cancel();
          activeAnimsRef.current.delete(id);
        }
      });

      committedRectsRef.current = nextRects;
      lastNodesRef.current = nextNodes;
    });

    const ElementComp = readAppStudioExport(
      () => AppStudioElement
    ) as React.ElementType;
    return (
      <ElementComp ref={setContainerRef} {...rest}>
        {children}
      </ElementComp>
    );
  }
);
MotionSharedLayout.displayName = 'MotionSharedLayout';
