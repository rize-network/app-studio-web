import React from 'react';
import { View, ViewProps } from 'app-studio';
import type dynamicIconImportsType from 'lucide-react/dynamicIconImports';

// Type for valid Lucide icon names with autocomplete support, while also allowing
// custom registered icon names without type casts.
export type IconName = keyof typeof dynamicIconImportsType | (string & {});

export type IconComponent = React.ComponentType<any>;
export type IconMap = Record<string, IconComponent>;
export type IconLoader = (
  name: string
) =>
  | Promise<IconComponent | { default: IconComponent } | undefined>
  | IconComponent
  | undefined;

export function normalizeIconName(name: string): string {
  return name
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

interface IconRegistryStore {
  icons: Map<string, IconComponent>;
  loader: IconLoader | null;
  version: number;
}

const ICON_REGISTRY_KEY = Symbol.for('@app-studio/components/icon-registry/v1');

function getRegistryStore(): IconRegistryStore {
  const host = globalThis as typeof globalThis & {
    [ICON_REGISTRY_KEY]?: IconRegistryStore;
  };
  if (!host[ICON_REGISTRY_KEY]) {
    host[ICON_REGISTRY_KEY] = {
      icons: new Map<string, IconComponent>(),
      loader: null,
      version: 0,
    };
  }
  return host[ICON_REGISTRY_KEY];
}

export function registerIcons(icons: IconMap): void {
  const store = getRegistryStore();
  for (const [key, component] of Object.entries(icons)) {
    if (!component) continue;
    store.icons.set(key, component);
    store.icons.set(normalizeIconName(key), component);
  }
}

export function clearRegisteredIcons(): void {
  const store = getRegistryStore();
  store.icons.clear();
  store.loader = null;
  store.version += 1;
}

export function registerIconLoader(loader: IconLoader | null): void {
  const store = getRegistryStore();
  store.loader = loader;
  store.version += 1;
}

export function getRegisteredIconLoader(): {
  loader: IconLoader | null;
  version: number;
} {
  const store = getRegistryStore();
  return { loader: store.loader, version: store.version };
}

export function resolveIconFromMap(
  icons: IconMap | undefined,
  name: string | undefined
): IconComponent | undefined {
  if (!icons || !name) return undefined;
  if (Object.prototype.hasOwnProperty.call(icons, name)) {
    return icons[name];
  }
  const normalized = normalizeIconName(name);
  if (Object.prototype.hasOwnProperty.call(icons, normalized)) {
    return icons[normalized];
  }
  for (const [key, component] of Object.entries(icons)) {
    if (component && normalizeIconName(key) === normalized) {
      return component;
    }
  }
  return undefined;
}

export function getRegisteredIcon(
  name: string | undefined
): IconComponent | undefined {
  if (!name) return undefined;
  const store = getRegistryStore();
  return store.icons.get(name) ?? store.icons.get(normalizeIconName(name));
}

const reportedNames = new Set<string>();

/** An unknown name renders nothing, so say it once while developing. */
export function warnAboutUnknownIcon(name: string): void {
  if (process.env.NODE_ENV === 'production' || reportedNames.has(name)) return;
  reportedNames.add(name);
  console.warn(
    `[Icon] "${name}" is not registered, so nothing is rendered. ` +
      'Pass the glyph with `icon={...}`, register it with `registerIcons({ ... })`, ' +
      'or resolve every name with `registerIconLoader(...)`.'
  );
}

// Base icon interface with added transform and orientation.
// `name` and `size` are explicitly Omit'd from ViewProps because Icon narrows
// them: `name` → `IconName` (icon-id union), `size` → number | string.
export interface IconProps
  extends Omit<ViewProps, 'orientation' | 'name' | 'size'> {
  color?: ViewProps['color'];
  filled?: boolean;
  orientation?: 'left' | 'right' | 'up' | 'down';
  name?: IconName;
  /**
   * Explicit icon component (e.g. `icon={Search}` from `lucide-react`) or React element.
   * Preferred for tree-shaking because it bundles only the imported icon.
   */
  icon?: IconComponent | React.ReactElement;
  /**
   * Per-instance icon lookup map for `name` resolution without bundling all icons.
   */
  icons?: IconMap;
  /**
   * Per-instance loader for `name`, used before the one set with
   * `registerIconLoader`. Keep the same function between renders.
   */
  loader?: IconLoader;
  strokeWidth?: ViewProps['strokeWidth'];
  size?: number | string;
  fallback?: React.ReactNode;
}

// Default wrapper component for consistent sizing and styling
export const IconWrapper: React.FC<IconProps> = React.memo(
  ({
    widthHeight,
    color = 'currentColor',
    transform,
    orientation = 'up',
    children,
    ...rest
  }) => (
    <View
      widthHeight={widthHeight}
      color={color}
      display="flex"
      alignItems="center"
      justifyContent="center"
      transform={
        transform
          ? transform
          : orientation === 'left'
          ? 'rotate(-90deg)'
          : orientation === 'right'
          ? 'rotate(90deg)'
          : orientation === 'up'
          ? 'rotate(0deg)'
          : orientation === 'down'
          ? 'rotate(180deg)'
          : 'none'
      }
      {...rest}
    >
      {children}
    </View>
  )
);
