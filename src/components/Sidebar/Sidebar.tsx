import React, { useId } from 'react';
import { SidebarProps, SidebarType } from './Sidebar/Sidebar.props';
import { useSidebarState } from './Sidebar/Sidebar.state';
import {
  SidebarProvider,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarView,
  SideBarNavItem,
  useSidebarContext,
} from './Sidebar/Sidebar.view';
import { MotionScope } from 'src/design-system/motion';
// This component serves as the main entry point for the Sidebar, orchestrating its various parts (state, view, context) to provide a complete and customizable sidebar solution with properties for appearance, behavior, and responsiveness.
const SidebarComponent: React.FC<SidebarProps> = ({
  children,
  position = 'left',
  size = 'md',
  variant = 'default',
  defaultExpanded = true,
  expanded,
  onExpandedChange,
  fixed = false,
  hasBackdrop = true,
  showToggleButton = true,
  expandedWidth,
  collapsedWidth,
  breakpoint = 768,
  breakpointBehavior = 'overlay',
  views,
  disableMotion = false,
  ...props
}) => {
  const sidebarId = useId();
  const { isExpanded, toggleExpanded, expand, collapse, isMobile } =
    useSidebarState(defaultExpanded, expanded, onExpandedChange, breakpoint);
  return (
    <MotionScope disableMotion={disableMotion}>
      <SidebarProvider
        value={{
          isExpanded,
          toggleExpanded,
          expand,
          collapse,
          position,
          size,
          variant,
          views,
          disableMotion,
          indicatorLayoutId: `sidebar-indicator-${sidebarId}`,
        }}
      >
        <SidebarView
          position={position}
          size={size}
          variant={variant}
          fixed={fixed}
          hasBackdrop={hasBackdrop}
          showToggleButton={showToggleButton}
          expandedWidth={expandedWidth}
          collapsedWidth={collapsedWidth}
          breakpoint={breakpoint}
          breakpointBehavior={breakpointBehavior}
          isExpanded={isExpanded}
          isMobile={isMobile}
          toggleExpanded={toggleExpanded}
          expand={expand}
          collapse={collapse}
          views={views}
          disableMotion={disableMotion}
          {...props}
        >
          {children}
        </SidebarView>
      </SidebarProvider>
    </MotionScope>
  );
};
export const Sidebar = SidebarComponent as SidebarType;
Sidebar.Header = SidebarHeader;
Sidebar.Content = SidebarContent;
Sidebar.Footer = SidebarFooter;
Sidebar.Item = SideBarNavItem;
Sidebar.useContext = useSidebarContext;
