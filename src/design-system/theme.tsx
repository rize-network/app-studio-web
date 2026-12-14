import React, {
  Context,
  createContext,
  ReactNode,
  useContext,
  useMemo,
} from 'react';
import * as AppStudio from 'app-studio';
import type { MotionTokens } from 'app-studio';
import defaultConfig from './configs/default.json';
import { DesignSystemScope } from './DesignSystemScope';
import { DESIGN_SYSTEM_MOTION_TOKENS } from './motion';
import {
  DesignSystemAppearance,
  DesignSystemComponentConfigFor,
  DesignSystemComponentName,
  DesignSystemConfig,
  DesignSystemContextValue,
  DesignSystemStylePrecedence,
} from './types';
import {
  getDesignSystemComponentProps,
  mergeComponentDefaults,
  mergeDesignSystemComponentProps,
} from './utils';

const contextKey = Symbol.for(
  '@app-studio/components/design-system-context/v1'
);

function getDesignSystemContext() {
  // A copied theme and the npm entry can coexist in one React tree. Share the
  // context for that React runtime. Provider values still live in the tree.
  const scope = globalThis as typeof globalThis & {
    [contextKey]?: WeakMap<
      typeof createContext,
      Context<DesignSystemContextValue>
    >;
  };
  const contexts = (scope[contextKey] ??= new WeakMap());
  const existing = contexts.get(createContext);
  if (existing) return existing;

  const context = createContext<DesignSystemContextValue>({ isEnabled: false });
  contexts.set(createContext, context);
  return context;
}

const DesignSystemContext = getDesignSystemContext();

export interface DesignSystemProviderProps {
  children: ReactNode;
  config?: DesignSystemConfig;
  /**
   * Explicitly pin the appearance for this subtree (light/dark). When omitted,
   * the provider follows the **global** theme mode (so a light/dark toggle
   * flips the design system), falling back to the config's `defaultAppearance`
   * only when there is no surrounding ThemeProvider.
   */
  mode?: DesignSystemAppearance;
  /** Document that owns the subtree and its theme stylesheet (for iframe portals). */
  targetWindow?: Window;
  /**
   * Render no ThemeProvider of its own: colours and mode come from the
   * surrounding ThemeProvider (an app's `brand`), and this provider only
   * supplies the component configuration. Without it (the default), the
   * config's `theme` is applied through a nested ThemeProvider.
   */
  inheritTheme?: boolean;
  /** Standard precedence applies theme defaults, then variant styles, then instance overrides. */
  stylePrecedence?: DesignSystemStylePrecedence;
  /** Motion token overrides forwarded to app-studio's MotionProvider via ThemeProvider. */
  motion?: MotionTokens;
}

export const DesignSystemProvider: React.FC<DesignSystemProviderProps> = ({
  children,
  config,
  mode,
  targetWindow,
  inheritTheme = false,
  stylePrecedence = 'standard',
  motion,
}) => {
  const resolvedConfig = config ?? (defaultConfig as DesignSystemConfig);

  // Follow the active global theme mode so a light/dark toggle actually flips
  // the design system. An explicit `mode` prop pins the subtree; otherwise we
  // inherit the surrounding ThemeProvider's mode and fall back to the config's
  // declared default appearance when no provider is present.
  const useThemeHook = Object.prototype.hasOwnProperty.call(
    AppStudio,
    'useTheme'
  )
    ? AppStudio.useTheme
    : undefined;
  const useMotionHook = Object.prototype.hasOwnProperty.call(
    AppStudio,
    'useMotion'
  )
    ? AppStudio.useMotion
    : undefined;
  const { themeMode } =
    typeof useThemeHook === 'function'
      ? useThemeHook()
      : { themeMode: undefined };
  const parentMotion =
    typeof useMotionHook === 'function' ? useMotionHook() : undefined;
  const effectiveMode: DesignSystemAppearance =
    mode ?? themeMode ?? resolvedConfig.metadata.defaultAppearance;
  const theme = useMemo(
    () => ({ ...resolvedConfig.theme }),
    [resolvedConfig.theme]
  );
  const effectiveMotion = useMemo<MotionTokens>(() => {
    const configMotion = resolvedConfig.motion ?? resolvedConfig.tokens?.motion;
    const parentReducedMode = parentMotion?.tokens?.reducedMotion;
    return {
      duration: {
        ...DESIGN_SYSTEM_MOTION_TOKENS.duration,
        ...configMotion?.duration,
        ...motion?.duration,
      },
      ease: {
        ...DESIGN_SYSTEM_MOTION_TOKENS.ease,
        ...configMotion?.ease,
        ...motion?.ease,
      },
      stagger: {
        ...DESIGN_SYSTEM_MOTION_TOKENS.stagger,
        ...configMotion?.stagger,
        ...motion?.stagger,
      },
      reducedMotion:
        motion?.reducedMotion ??
        configMotion?.reducedMotion ??
        (parentReducedMode && parentReducedMode !== 'user'
          ? parentReducedMode
          : DESIGN_SYSTEM_MOTION_TOKENS.reducedMotion),
      paused:
        motion?.paused ?? configMotion?.paused ?? parentMotion?.paused ?? false,
    };
  }, [
    motion,
    resolvedConfig.motion,
    resolvedConfig.tokens?.motion,
    parentMotion?.tokens?.reducedMotion,
    parentMotion?.paused,
  ]);
  const themeOptions = {
    mode: effectiveMode,
    targetWindow,
    transparentWrapper: true,
    motion: effectiveMotion,
  };

  const value = useMemo(
    () => ({
      config: resolvedConfig,
      configId: resolvedConfig.metadata.id,
      isEnabled: true,
      stylePrecedence,
    }),
    [resolvedConfig, stylePrecedence]
  );

  // Delegate token resolution to app-studio's ThemeProvider: it emits
  // `--theme-<slot>` CSS variables from the theme object and registers them
  // with its color resolver, so `theme-primary`, `theme-canvas`, etc. work
  // anywhere a component uses them. `transparentWrapper` is auto-inferred
  // (nested under another ThemeProvider) and keeps the page layout intact.
  const scoped = (
    <DesignSystemScope
      id={resolvedConfig.metadata.id}
      appearance={effectiveMode}
    >
      {children}
    </DesignSystemScope>
  );

  const Provider = Object.prototype.hasOwnProperty.call(
    AppStudio,
    'ThemeProvider'
  )
    ? AppStudio.ThemeProvider
    : undefined;
  if (inheritTheme || !Provider) {
    return (
      <DesignSystemContext.Provider value={value}>
        {scoped}
      </DesignSystemContext.Provider>
    );
  }

  return (
    <DesignSystemContext.Provider value={value}>
      <Provider theme={theme} {...themeOptions}>
        {scoped}
      </Provider>
    </DesignSystemContext.Provider>
  );
};

export const useDesignSystem = () => useContext(DesignSystemContext);

export const useDesignSystemComponentProps = <
  Name extends DesignSystemComponentName
>(
  componentName: Name
): DesignSystemComponentConfigFor<Name> => {
  const { config, stylePrecedence } = useDesignSystem();
  return getDesignSystemComponentProps(
    componentName,
    config,
    stylePrecedence
  ) as DesignSystemComponentConfigFor<Name>;
};

export const useMergedDesignSystemComponentProps = <
  T extends Record<string, any>
>(
  componentName: DesignSystemComponentName,
  props: T
): T => {
  const { config } = useDesignSystem();
  return mergeDesignSystemComponentProps(componentName, props, config);
};

/** Keep theme views separate until the component knows which variant to apply. */
export function useDesignSystemComponentLayers<
  T extends { views?: Record<string, any> }
>(
  componentName: DesignSystemComponentName,
  props: T
): { props: T; themeViews?: T['views'] } {
  const { config, stylePrecedence } = useDesignSystem();
  const defaults = getDesignSystemComponentProps(
    componentName,
    config,
    stylePrecedence
  );
  if (stylePrecedence !== 'standard') {
    return { props: mergeComponentDefaults(defaults, props) };
  }
  const { views, ...otherDefaults } = defaults;
  return {
    props: mergeComponentDefaults(otherDefaults, props),
    themeViews: (views ?? {}) as T['views'],
  };
}

export * from './motion';
export * from './types';
export * from './utils';
