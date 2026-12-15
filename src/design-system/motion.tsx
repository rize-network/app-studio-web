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

const FALLBACK_SPRING_LINEAR_CSS =
  'linear(0, 0.009, 0.035 2.1%, 0.141, 0.281 6.7%, 0.723 12.9%, 0.938 16.7%, 1.017, 1.077, 1.121, 1.149 24.3%, 1.159, 1.163, 1.161, 1.154 29.9%, 1.129 32.8%, 1.051 39.6%, 1.017 43.1%, 0.991, 0.977 51%, 0.974 53.8%, 0.975 57.1%, 0.997 69.8%, 1.003 76.9%, 1.004 83.8%, 1)';

const RESOLVED_SPRING_LINEAR_CSS =
  readAppStudioExport('SPRING_LINEAR_CSS') ?? FALLBACK_SPRING_LINEAR_CSS;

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
export const MOTION_EASE_SWITCH = 'cubic-bezier(0.34, 1.56, 0.64, 1)';

export const INSTANT_MOTION_CONFIG: EnterConfig = {
  from: {},
  duration: 0,
  ease: 'out',
};

export const OVERLAY_MOTION = {
  backdropEnter: {
    from: { opacity: 0 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  backdropExit: {
    from: { opacity: 0 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  modalEnter: {
    from: { opacity: 0, scale: 0.96, y: 6 },
    duration: 'base' as const,
    ease: 'spring' as const,
  },
  modalExit: {
    from: { opacity: 0, scale: 0.98, y: 2 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  // The host must outlive the nested panel during dismissal.
  panelBackdropExit: {
    from: { opacity: 0 },
    duration: 'base' as const,
    ease: 'inOut' as const,
  },
  actionSheetEnter: {
    from: { opacity: 0, y: '100%' },
    duration: 'slow' as const,
    ease: 'out' as const,
  },
  actionSheetExit: {
    from: { opacity: 0, y: '100%' },
    duration: 'base' as const,
    ease: 'out' as const,
  },
  tabContentEnter: {
    from: { opacity: 0 },
    duration: 'fast' as const,
    ease: 'out' as const,
  },
  feedbackEnter: {
    from: { opacity: 0, y: -3 },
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
      ? { opacity: 0, y: distance, scale: 0.97 }
      : side === 'left'
      ? { opacity: 0, x: distance, scale: 0.97 }
      : side === 'right'
      ? { opacity: 0, x: -distance, scale: 0.97 }
      : { opacity: 0, y: -distance, scale: 0.97 };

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

  const yOffset = isTop ? -10 : 10;
  const xOffset = isLeft ? -4 : isRight ? 4 : 0;

  return {
    enter: {
      from: {
        opacity: 0,
        y: yOffset,
        ...(xOffset !== 0 ? { x: xOffset } : {}),
        scale: 0.985,
      },
      duration: 'base',
      ease: 'spring',
    },
    exit: {
      from: {
        opacity: 0,
        y: isTop ? -8 : 8,
        ...(xOffset !== 0 ? { x: xOffset } : {}),
        scale: 0.985,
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
      reduced
        ? false
        : typeof preset === 'string'
        ? {
            duration: preset === 'spring' ? 'base' : preset,
            ease: preset === 'spring' ? 'spring' : 'out',
            properties: INTERACTIVE_PROPERTIES.split(', '),
          }
        : preset,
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
