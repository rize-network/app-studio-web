import React from 'react';
import type { StudioNoticeProps } from '../../StudioNotice/StudioNotice/StudioNotice.props';
import type {
  WorkspaceShellBreakpoint,
  WorkspaceShellDockConfig,
  WorkspaceShellRailConfig,
  WorkspaceShellStageConfig,
  WorkspaceShellStatusConfig,
  WorkspaceShellThemeSwitchConfig,
  WorkspaceShellTopbarConfig,
  WorkspaceShellTopbarHeight,
  WorkspaceShellUtilityItem,
} from './WorkspaceShell.props';

export const TOPBAR_HEIGHTS: Record<'sm' | 'md' | 'lg', number> = {
  sm: 44,
  md: 52,
  lg: 60,
};

export function resolveTopbarHeight(
  height?: WorkspaceShellTopbarHeight
): number {
  if (typeof height === 'number' && Number.isFinite(height)) {
    return height;
  }
  return TOPBAR_HEIGHTS[height ?? 'md'] ?? TOPBAR_HEIGHTS.md;
}

const BREAKPOINT_ORDER: Record<string, number> = {
  xs: 0,
  sm: 1,
  md: 2,
  lg: 3,
  xl: 4,
};

export function isMobileScreen(
  screen: string | undefined,
  mobileBreakpoint: WorkspaceShellBreakpoint = 'sm'
): boolean {
  if (!screen) return false;
  const current = BREAKPOINT_ORDER[screen];
  const threshold = BREAKPOINT_ORDER[mobileBreakpoint] ?? 1;
  if (current === undefined) return screen === 'xs' || screen === 'sm';
  return current <= threshold;
}

function isPlainConfigObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !React.isValidElement(value) &&
    !Array.isArray(value)
  );
}

export function isTopbarConfig(
  value: unknown
): value is WorkspaceShellTopbarConfig {
  if (!isPlainConfigObject(value)) return false;
  return (
    'height' in value ||
    'switcher' in value ||
    'quickItems' in value ||
    'quickItemsLabel' in value ||
    'quickItemsTrigger' in value ||
    'center' in value ||
    'status' in value ||
    'themeSwitch' in value ||
    'utilities' in value ||
    'mobileMenuLabel' in value ||
    'dockToggleLabel' in value ||
    'views' in value
  );
}

export function isRailConfig(
  value: unknown
): value is WorkspaceShellRailConfig {
  return isPlainConfigObject(value) && Array.isArray(value.items);
}

export function isStageConfig(
  value: unknown
): value is WorkspaceShellStageConfig {
  if (!isPlainConfigObject(value)) return false;
  return (
    'content' in value ||
    'surfaceTone' in value ||
    'overflow' in value ||
    'padding' in value ||
    'label' in value ||
    'views' in value
  );
}

export function isDockConfig(
  value: unknown
): value is WorkspaceShellDockConfig {
  return isPlainConfigObject(value) && 'content' in value;
}

export function isNoticeProps(value: unknown): value is StudioNoticeProps {
  return (
    isPlainConfigObject(value) &&
    'isOpen' in value &&
    'message' in value
  );
}

export function isStatusConfig(
  value: unknown
): value is WorkspaceShellStatusConfig {
  return isPlainConfigObject(value) && typeof value.label === 'string';
}

export function isThemeSwitchConfig(
  value: unknown
): value is WorkspaceShellThemeSwitchConfig {
  return isPlainConfigObject(value) && typeof value.onToggle === 'function';
}

export function isUtilityList(
  value: unknown
): value is WorkspaceShellUtilityItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (entry) =>
        isPlainConfigObject(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.label === 'string' &&
        typeof entry.onClick === 'function'
    )
  );
}
