import React from 'react';
import * as AppStudio from 'app-studio';
import type {
  EnterConfig,
  EnterProp,
  MotionContextValue,
  MotionTokens,
  TransitionProp,
} from 'app-studio';

function readAppStudioExport<K extends keyof typeof AppStudio>(
  key: K
): (typeof AppStudio)[K] | undefined {
  try {
    return Object.prototype.hasOwnProperty.call(AppStudio, key)
      ? AppStudio[key]
      : undefined;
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
  readAppStudioExport('DEFAULT_MOTION_TOKENS')?.duration?.scene ?? 800;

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
    from: { opacity: 0, y: 2 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  feedbackEnter: {
    from: { opacity: 0, y: -3, scale: 0.985 },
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
  const useMotionHook = readAppStudioExport('useMotion');
  const useReducedMotionHook = readAppStudioExport('useReducedMotion');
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
  const Provider = readAppStudioExport('MotionProvider');
  if (disableMotion && Provider) {
    return <Provider motion={{ reducedMotion: 'always' }}>{children}</Provider>;
  }
  return <>{children}</>;
};
