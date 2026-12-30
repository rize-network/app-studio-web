import type React from 'react';
import type { ViewProps } from 'app-studio';
import type { DropdownMenuItem } from '../../DropdownMenu/DropdownMenu/DropdownMenu.type';
import type { StudioNoticeProps } from '../../StudioNotice/StudioNotice/StudioNotice.props';

export type WorkspaceShellTopbarHeight = 'sm' | 'md' | 'lg' | number;

export type WorkspaceShellSurfaceTone =
  | 'inherit'
  | 'light-paper'
  | 'dark-canvas';

export type WorkspaceShellBreakpoint = 'xs' | 'sm' | 'md';

export interface WorkspaceShellStatusConfig {
  label: string;
  tone?: 'idle' | 'running' | 'success' | 'warning' | 'error';
  isRunning?: boolean;
  onStop?: () => void;
  stopLabel?: string;
}

export interface WorkspaceShellUtilityItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  isActive?: boolean;
  isDisabled?: boolean;
  badge?: string | number;
}

export interface WorkspaceShellThemeSwitchConfig {
  mode?: 'light' | 'dark';
  onToggle: () => void;
  label?: string;
}

export interface WorkspaceShellTopbarConfig {
  height?: WorkspaceShellTopbarHeight;
  switcher?: React.ReactNode;
  quickItems?: DropdownMenuItem[];
  quickItemsLabel?: string;
  quickItemsTrigger?: React.ReactNode;
  center?: React.ReactNode;
  status?: WorkspaceShellStatusConfig | React.ReactNode;
  themeSwitch?: WorkspaceShellThemeSwitchConfig | React.ReactNode;
  utilities?: WorkspaceShellUtilityItem[] | React.ReactNode;
  mobileMenuLabel?: string;
  dockToggleLabel?: string;
  views?: {
    container?: ViewProps;
    left?: ViewProps;
    center?: ViewProps;
    right?: ViewProps;
  };
}

export interface WorkspaceShellRailItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  isDisabled?: boolean;
  onClick?: () => void;
}

export interface WorkspaceShellRailConfig {
  items: WorkspaceShellRailItem[];
  activeId?: string;
  onSelect?: (id: string) => void;
  footer?: React.ReactNode;
  width?: number;
  label?: string;
  drawerTitle?: React.ReactNode;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  closeOnSelect?: boolean;
  views?: {
    container?: ViewProps;
    item?: ViewProps;
    drawer?: ViewProps;
  };
}

export interface WorkspaceShellStageConfig {
  content?: React.ReactNode;
  surfaceTone?: WorkspaceShellSurfaceTone;
  overflow?: 'auto' | 'hidden' | 'visible';
  padding?: number | string;
  label?: string;
  views?: {
    container?: ViewProps;
  };
}

export interface WorkspaceShellDockConfig {
  content: React.ReactNode;
  title?: React.ReactNode;
  headerActions?: React.ReactNode;
  side?: 'left' | 'right';
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  collapsible?: boolean;
  resizable?: boolean;
  /** Default percentage share on desktop (e.g. `28`). */
  defaultSize?: number;
  minWidth?: number;
  maxWidth?: number;
  width?: number | string;
  autoSaveId?: string;
  mobilePlacement?: 'bottom' | 'right';
  label?: string;
  closeLabel?: string;
  views?: {
    container?: ViewProps;
    header?: ViewProps;
    body?: ViewProps;
  };
}

export interface WorkspaceShellViews {
  container?: ViewProps;
  body?: ViewProps;
  topbar?: ViewProps;
  rail?: ViewProps;
  stage?: ViewProps;
  dock?: ViewProps;
  floatingBar?: ViewProps;
  notice?: ViewProps;
}

export interface WorkspaceShellProps extends Omit<ViewProps, 'children'> {
  topbar?: WorkspaceShellTopbarConfig | React.ReactNode;
  rail?: WorkspaceShellRailConfig | React.ReactNode;
  railOpen?: boolean;
  defaultRailOpen?: boolean;
  onRailOpenChange?: (open: boolean) => void;
  railWidth?: number;
  railLabel?: string;
  stage?: WorkspaceShellStageConfig | React.ReactNode;
  children?: React.ReactNode;
  surfaceTone?: WorkspaceShellSurfaceTone;
  dock?: WorkspaceShellDockConfig | React.ReactNode;
  dockOpen?: boolean;
  defaultDockOpen?: boolean;
  onDockOpenChange?: (open: boolean) => void;
  floatingBar?: React.ReactNode;
  floatingBarMaxWidth?: number | string;
  notice?: StudioNoticeProps | React.ReactNode;
  mobileBreakpoint?: WorkspaceShellBreakpoint;
  disableMotion?: boolean;
  views?: WorkspaceShellViews;
}
