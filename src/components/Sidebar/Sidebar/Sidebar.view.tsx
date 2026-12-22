import React, { createContext, useContext } from 'react';
import { View, Vertical, Horizontal, Text, Presence } from 'app-studio';
import { ChevronIcon } from '../../Icon/Icon';
import {
  SidebarProps,
  SidebarHeaderProps,
  SidebarContentProps,
  SidebarFooterProps,
  SidebarItemProps,
} from './Sidebar.props';
import {
  SidebarSizes,
  SidebarVariants,
  SidebarPositions,
  SidebarElevations,
  SidebarTransitions,
} from './Sidebar.style';
import { SidebarContextType } from './Sidebar.type';
import { Badge } from '../../Badge/Badge';
import {
  MotionSharedLayout,
  OVERLAY_MOTION,
  useComponentMotion,
} from '../../../design-system/motion';
// Initializes the React context for the Sidebar component, providing a way to share the sidebar's state and functions throughout the component tree with default values.
const SidebarContext = createContext<SidebarContextType>({
  isExpanded: true,
  toggleExpanded: () => {},
  expand: () => {},
  collapse: () => {},
  position: 'left',
  size: 'md',
  variant: 'default',
  disableMotion: false,
  indicatorLayoutId: undefined,
});
// Custom hook that allows components to easily consume the `SidebarContext` and access its shared values like `isExpanded` and `toggleExpanded`.
export const useSidebarContext = () => useContext(SidebarContext);
// Provides the `SidebarContext` value to its children, making the sidebar's state and actions available to all descendant components within its scope.
export const SidebarProvider: React.FC<{
  value: SidebarContextType;
  children: React.ReactNode;
}> = ({ value, children }) => {
  return (
    <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>
  );
};
// Renders the header section of the Sidebar, optionally including a toggle button to expand or collapse the sidebar based on its current state.
export const SidebarHeader: React.FC<SidebarHeaderProps> = ({
  children,
  showToggleButton = true,
  views,
  ...props
}) => {
  // Retrieves the current expansion state, toggle function, and position from the `SidebarContext` to control the header's appearance and behavior.
  const { isExpanded, toggleExpanded, position, disableMotion } =
    useSidebarContext();
  const { reduced, transition } = useComponentMotion(disableMotion);
  const chevronRotate =
    position === 'left' ? (isExpanded ? 0 : 180) : isExpanded ? 180 : 0;
  return (
    <Horizontal
      width="100%"
      padding="16px"
      borderBottomWidth="1px"
      borderBottomStyle="solid"
      borderBottomColor="color-gray-200"
      alignItems="center"
      justifyContent={isExpanded ? 'space-between' : 'center'}
      {...views?.header}
      {...props}
    >
      {isExpanded && children}
      {showToggleButton && (
        <View
          as="button"
          fontFamily="inherit"
          display="flex"
          alignItems="center"
          justifyContent="center"
          width="32px"
          height="32px"
          borderWidth="1px"
          borderStyle="solid"
          borderColor="color-gray-200"
          borderRadius="4px"
          backgroundColor="transparent"
          cursor="pointer"
          interactive={reduced ? undefined : 'subtle'}
          transition={transition('fast')}
          _hover={{ backgroundColor: 'color-gray-100' }}
          onClick={toggleExpanded}
          aria-expanded={isExpanded}
          aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
          {...views?.toggleButton}
        >
          <View
            display="flex"
            alignItems="center"
            justifyContent="center"
            transition={transition('fast')}
            rotate={chevronRotate}
          >
            <ChevronIcon
              orientation="left"
              widthHeight={16}
              {...views?.toggleButtonIcon}
            />
          </View>
        </View>
      )}
    </Horizontal>
  );
};
export const SidebarContent: React.FC<SidebarContentProps> = ({
  children,
  views,
  ...props
}) => {
  const { isExpanded, disableMotion } = useSidebarContext();
  return (
    <MotionSharedLayout
      duration="base"
      ease="out"
      axis="y"
      disableMotion={disableMotion}
    >
      <View
        flex="1"
        width="100%"
        overflowY="auto"
        overflowX="hidden"
        padding={isExpanded ? '16px' : '8px'}
        {...views?.content}
        {...props}
      >
        {children}
      </View>
    </MotionSharedLayout>
  );
};
export const SidebarFooter: React.FC<SidebarFooterProps> = ({
  children,
  views,
  ...props
}) => {
  const { isExpanded } = useSidebarContext();
  return (
    <View
      width="100%"
      // Matches SidebarContent: tighter gutters on the collapsed rail.
      padding={isExpanded ? '16px' : '8px'}
      borderTopWidth="1px"
      borderTopStyle="solid"
      borderTopColor="color-gray-200"
      {...views?.footer}
      {...props}
    >
      {/*
        Children render in both states, as they do in SidebarHeader and
        SidebarContent.

        This used to be `isExpanded ? children : null`, which silently threw the
        footer away on the collapsed rail: a consumer could not offer an avatar
        or a sign-out control there at all, and what remained was an empty
        bordered strip at the bottom of the sidebar. Deciding what a 64px
        footer shows belongs to the consumer, which can read `isExpanded` from
        `Sidebar.useContext()` — the same way this component does.
      */}
      {children}
    </View>
  );
};
export const SidebarView: React.FC<SidebarProps> = ({
  children,
  position = 'left',
  size = 'md',
  variant = 'default',
  fixed = false,
  hasBackdrop = true,
  expandedWidth,
  collapsedWidth,
  breakpoint,
  breakpointBehavior = 'overlay',
  elevation = 'none',
  transitionPreset = 'normal',
  ariaLabel = 'Sidebar navigation',
  showToggleButton,
  toggleExpanded,
  expand,
  isExpanded,
  isMobile,
  collapse,
  views,
  disableMotion = false,
  themeMode: elementMode,
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const sizeConfig = SidebarSizes[size];
  const width = isExpanded
    ? expandedWidth || sizeConfig.expandedWidth
    : collapsedWidth || sizeConfig.collapsedWidth;
  const isVisible = !isMobile || (isMobile && breakpointBehavior !== 'hide');
  const position_type =
    fixed || (isMobile && breakpointBehavior === 'overlay')
      ? 'fixed'
      : 'relative';
  const showBackdrop =
    hasBackdrop && isMobile && isExpanded && breakpointBehavior === 'overlay';
  const resolvedTransition = reduced
    ? false
    : SidebarTransitions[transitionPreset];
  return (
    <>
      <Presence
        show={showBackdrop}
        enter={OVERLAY_MOTION.backdropEnter}
        exit={OVERLAY_MOTION.backdropExit}
        unmountOnExit
      >
        <View
          position="fixed"
          top={0}
          left={0}
          width="100vw"
          height="100vh"
          backgroundColor="color-dark-50-360"
          zIndex={998}
          data-state={showBackdrop ? 'open' : 'closed'}
          onClick={collapse}
          {...views?.backdrop}
        />
      </Presence>
      {isVisible && (
        <Vertical
          position={position_type}
          top={0}
          height="100vh"
          width={width}
          zIndex={999}
          data-state={isExpanded ? 'expanded' : 'collapsed'}
          transform={
            isMobile && breakpointBehavior === 'overlay' && !isExpanded
              ? `translateX(${position === 'left' ? '-100%' : '100%'})`
              : 'translateX(0)'
          }
          role="navigation"
          aria-label={ariaLabel}
          {...SidebarVariants[variant]}
          {...SidebarPositions[position]}
          {...SidebarElevations[elevation]}
          transition={resolvedTransition}
          {...views?.container}
          {...props}
        >
          {React.Children.map(children, (child) => {
            return child;
          })}
        </Vertical>
      )}
    </>
  );
};
export const SideBarNavItem = ({
  icon,
  label,
  isActive = false,
  isDisabled = false,
  badge,
  views,
  ariaLabel,
  href,
  ...props
}: SidebarItemProps) => {
  const { isExpanded, disableMotion, indicatorLayoutId } = useSidebarContext();
  const { reduced, transition } = useComponentMotion(disableMotion);
  const showSlidingIndicator = Boolean(isActive && indicatorLayoutId);
  return (
    <Horizontal
      {...(href && !isDisabled
        ? { as: 'a', href }
        : { as: 'button', type: 'button', disabled: isDisabled })}
      width="100%"
      margin={0}
      borderWidth={0}
      textAlign="left"
      textDecoration="none"
      fontFamily="inherit"
      fontSize="inherit"
      lineHeight="inherit"
      position="relative"
      alignItems="center"
      justifyContent={!isExpanded ? 'center' : undefined}
      gap={12}
      padding="8px 12px"
      borderRadius="6px"
      backgroundColor={
        isActive && !showSlidingIndicator ? 'theme-primary-100' : 'transparent'
      }
      color={
        isDisabled
          ? 'color-gray-400'
          : isActive
          ? 'theme-primary'
          : 'color-gray-700'
      }
      fontWeight={isActive ? '600' : '500'}
      cursor={isDisabled ? 'not-allowed' : 'pointer'}
      opacity={isDisabled ? 0.6 : 1}
      data-state={isActive ? 'active' : 'inactive'}
      aria-label={ariaLabel ?? (isExpanded ? undefined : label)}
      aria-current={isActive ? 'page' : undefined}
      interactive={isDisabled || reduced ? undefined : 'subtle'}
      transition={transition('fast')}
      on={{
        hover: isDisabled
          ? {}
          : {
              backgroundColor: isActive
                ? 'theme-primary-100'
                : 'color-gray-100',
            },
      }}
      {...props}
    >
      {showSlidingIndicator && (
        <View
          layoutId={indicatorLayoutId}
          aria-hidden="true"
          data-sidebar-indicator=""
          position="absolute"
          top={0}
          right={0}
          bottom={0}
          left={0}
          borderRadius="6px"
          backgroundColor="theme-primary-100"
          pointerEvents="none"
          zIndex={0}
        />
      )}
      {icon && (
        <View position="relative" zIndex={1} display="flex" alignItems="center">
          {icon}
        </View>
      )}
      {isExpanded && (
        <View
          position="relative"
          zIndex={1}
          display="inline-grid"
          alignItems="center"
        >
          <Text
            aria-hidden="true"
            fontWeight="600"
            visibility="hidden"
            style={{ gridArea: '1 / 1' }}
          >
            {label}
          </Text>
          <Text style={{ gridArea: '1 / 1' }}>{label}</Text>
        </View>
      )}
      {isExpanded && badge && (
        <View position="relative" zIndex={1}>
          <Badge {...views?.navItemBagde}>{badge}</Badge>
        </View>
      )}
    </Horizontal>
  );
};
