import React from 'react';
import { Horizontal, Vertical, View, type ViewProps } from 'app-studio';
import { StudioNotice } from '../StudioNotice/StudioNotice';
import type { StudioNoticeProps } from '../StudioNotice/StudioNotice/StudioNotice.props';
import { WorkspaceShellView } from './WorkspaceShell/WorkspaceShell.view';
import type { WorkspaceShellProps } from './WorkspaceShell/WorkspaceShell.props';

const WorkspaceShellTopbar: React.FC<ViewProps> = ({ children, ...props }) => (
  <Horizontal
    alignItems="center"
    gap={8}
    width="100%"
    minWidth={0}
    {...props}
  >
    {children}
  </Horizontal>
);

const WorkspaceShellRail: React.FC<ViewProps> = ({ children, ...props }) => (
  <Vertical gap={4} padding={8} alignItems="center" {...props}>
    {children}
  </Vertical>
);

const WorkspaceShellStage: React.FC<ViewProps> = ({ children, ...props }) => (
  <View
    position="relative"
    flex={1}
    minWidth={0}
    minHeight={0}
    width="100%"
    height="100%"
    {...props}
  >
    {children}
  </View>
);

const WorkspaceShellDock: React.FC<ViewProps> = ({ children, ...props }) => (
  <Vertical flex={1} minWidth={0} minHeight={0} height="100%" {...props}>
    {children}
  </Vertical>
);

const WorkspaceShellFloatingBar: React.FC<ViewProps> = ({
  children,
  ...props
}) => (
  <View
    pointerEvents="auto"
    borderRadius={16}
    shadow="lg"
    backgroundColor="theme-surface"
    borderWidth={1}
    borderStyle="solid"
    borderColor="theme-border"
    padding={8}
    {...props}
  >
    {children}
  </View>
);

const WorkspaceShellNotice: React.FC<StudioNoticeProps> = (props) => (
  <StudioNotice {...props} placement={props.placement ?? 'inline'} />
);

type WorkspaceShellCompound = React.FC<WorkspaceShellProps> & {
  Topbar: typeof WorkspaceShellTopbar;
  Rail: typeof WorkspaceShellRail;
  Stage: typeof WorkspaceShellStage;
  Dock: typeof WorkspaceShellDock;
  FloatingBar: typeof WorkspaceShellFloatingBar;
  Notice: typeof WorkspaceShellNotice;
};

const WorkspaceShellComponent: React.FC<WorkspaceShellProps> = (props) => (
  <WorkspaceShellView {...props} />
);

export const WorkspaceShell = Object.assign(WorkspaceShellComponent, {
  Topbar: WorkspaceShellTopbar,
  Rail: WorkspaceShellRail,
  Stage: WorkspaceShellStage,
  Dock: WorkspaceShellDock,
  FloatingBar: WorkspaceShellFloatingBar,
  Notice: WorkspaceShellNotice,
}) as WorkspaceShellCompound;

export type {
  WorkspaceShellBreakpoint,
  WorkspaceShellDockConfig,
  WorkspaceShellProps,
  WorkspaceShellRailConfig,
  WorkspaceShellRailItem,
  WorkspaceShellStageConfig,
  WorkspaceShellStatusConfig,
  WorkspaceShellSurfaceTone,
  WorkspaceShellThemeSwitchConfig,
  WorkspaceShellTopbarConfig,
  WorkspaceShellTopbarHeight,
  WorkspaceShellUtilityItem,
  WorkspaceShellViews,
} from './WorkspaceShell/WorkspaceShell.props';
