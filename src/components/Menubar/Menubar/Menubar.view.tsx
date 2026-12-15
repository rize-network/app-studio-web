import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
} from 'react';
import {
  View,
  ViewProps,
  Horizontal,
  Vertical,
  Presence,
} from 'app-studio';
import {
  MenubarContextType,
  MenubarItem as MenubarItemType,
  Orientation,
  Size,
  Variant,
} from './Menubar.type';
import {
  MenubarRootProps,
  MenubarMenuProps,
  MenubarTriggerProps,
  MenubarContentProps,
  MenubarItemProps,
  MenubarSeparatorProps,
} from './Menubar.props';
import {
  MenubarSizes,
  MenubarVariants,
  MenubarOrientations,
  MenubarItemStates,
} from './Menubar.style';
import {
  getPopoverMotion,
  getPopoverTransformOrigin,
  MotionSharedLayout,
  OverlaySide,
  useComponentMotion,
} from '../../../design-system/motion';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Initializes the MenubarContext with default values, providing a central place to manage the state and actions for menubar items.
const MenubarContext = createContext<MenubarContextType>({
  activeMenuId: null,
  setActiveMenuId: () => {},
  openMenuId: null,
  setOpenMenuId: () => {},
  isMenuOpen: () => false,
  toggleMenu: () => {},
  orientation: 'horizontal',
  size: 'md',
  variant: 'default',
  triggerRefs: { current: {} },
  disableMotion: false,
  indicatorLayoutId: undefined,
});
// A custom hook to conveniently access the current context values from the MenubarContext, allowing components to interact with menubar state.
export const useMenubarContext = () => useContext(MenubarContext);
// Provides the menubar context to its child components, making menubar-related state and functions available throughout the menubar's sub-components.
export const MenubarProvider: React.FC<{
  value: MenubarContextType;
  children: React.ReactNode;
}> = ({ value, children }) => {
  return (
    <MenubarContext.Provider value={value}>{children}</MenubarContext.Provider>
  );
};
// The root component for the menubar, responsible for defining the overall orientation, size, and variant, and rendering its children within a flexible container.
export const MenubarRoot: React.FC<MenubarRootProps> = ({
  children,
  orientation = 'horizontal',
  size = 'md',
  variant = 'default',
  views,
  ...props
}) => {
  const { activeMenuId, disableMotion } = useMenubarContext();
  // Dynamically selects the layout container (Horizontal or Vertical) based on the menubar's specified orientation.
  const Container = orientation === 'horizontal' ? Horizontal : Vertical;
  return (
    <MotionSharedLayout
      duration="fast"
      ease="out"
      axis={orientation === 'horizontal' ? 'x' : 'y'}
      disableMotion={disableMotion}
      data-active-menu={activeMenuId ?? undefined}
    >
      <Container
        role="menubar"
        aria-orientation={orientation}
        {...MenubarOrientations[orientation]}
        {...MenubarVariants[variant]}
        {...views?.container}
        {...props}
      >
        {children}
      </Container>
    </MotionSharedLayout>
  );
};
export const MenubarMenu: React.FC<MenubarMenuProps> = ({
  children,
  id,
  disabled = false,
  views,
}) => {
  const { orientation } = useMenubarContext();
  const Container = orientation === 'horizontal' ? Horizontal : Vertical;
  return (
    <Container
      role="none"
      position="relative"
      opacity={disabled ? 0.5 : 1}
      pointerEvents={disabled ? 'none' : 'auto'}
      {...views?.menu}
    >
      {React.Children.map(children, (child) => {
        if (React.isValidElement<Record<string, unknown>>(child)) {
          return React.cloneElement(child, {
            ...child.props,
            menuId: id,
          });
        }
        return child;
      })}
    </Container>
  );
};
export const MenubarTrigger: React.FC<MenubarTriggerProps> = ({
  children,
  menuId,
  disabled = false,
  views,
}) => {
  const {
    activeMenuId,
    setActiveMenuId,
    toggleMenu,
    isMenuOpen,
    size,
    triggerRefs,
    disableMotion,
    indicatorLayoutId,
  } = useMenubarContext();
  const { transition } = useComponentMotion(disableMotion);
  const triggerRef = useRef<HTMLDivElement>(null);
  const isActive = activeMenuId === menuId;
  const isOpen = isMenuOpen(menuId);
  const showSlidingIndicator = Boolean(isActive && indicatorLayoutId);
  useEffect(() => {
    if (triggerRef.current && menuId) {
      triggerRefs.current[menuId] = triggerRef.current;
    }
    return () => {
      if (menuId) {
        delete triggerRefs.current[menuId];
      }
    };
  }, [menuId, triggerRefs]);
  const handleClick = () => {
    if (disabled) return;
    setActiveMenuId(menuId);
    toggleMenu(menuId);
  };
  return (
    <View
      ref={triggerRef}
      id="menubar-trigger"
      role="menuitem"
      aria-haspopup="true"
      aria-expanded={isOpen}
      data-state={isOpen ? 'open' : 'closed'}
      position="relative"
      borderRadius={6}
      userSelect="none"
      display="flex"
      alignItems="center"
      justifyContent="space-between"
      transition={transition('fast')}
      {...MenubarSizes[size]}
      {...(isActive
        ? showSlidingIndicator
          ? { fontWeight: MenubarItemStates.active.fontWeight }
          : MenubarItemStates.active
        : {})}
      {...(disabled ? MenubarItemStates.disabled : {})}
      cursor={disabled ? 'not-allowed' : 'pointer'}
      _hover={!disabled ? MenubarItemStates.hover : {}}
      onClick={handleClick}
      {...views?.trigger}
    >
      {showSlidingIndicator && (
        <View
          layoutId={indicatorLayoutId}
          aria-hidden="true"
          data-menubar-indicator=""
          position="absolute"
          top={0}
          right={0}
          bottom={0}
          left={0}
          borderRadius={6}
          backgroundColor="color-gray-200"
          pointerEvents="none"
          zIndex={0}
        />
      )}
      <View
        position="relative"
        zIndex={1}
        display="inline-grid"
        alignItems="center"
        justifyContent="center"
      >
        {/* Invisible bold clone reserves active width so switching menus causes 0px shift */}
        <View
          as="span"
          aria-hidden="true"
          fontWeight="600"
          visibility="hidden"
          display="flex"
          alignItems="center"
          style={{ gridArea: '1 / 1' }}
        >
          {children}
        </View>
        <View
          as="span"
          display="flex"
          alignItems="center"
          style={{ gridArea: '1 / 1' }}
        >
          {children}
        </View>
      </View>
    </View>
  );
};
export const MenubarContent: React.FC<MenubarContentProps> = ({
  children,
  menuId,
  views,
}) => {
  const { isMenuOpen, orientation, triggerRefs } = useMenubarContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const computeMenuPosition = () => {
    if (!menuId || !triggerRefs.current[menuId]) return null;
    const contentRect = contentRef.current?.getBoundingClientRect();
    const triggerRect = triggerRefs.current[menuId]!.getBoundingClientRect();
    const contentWidth = Math.max(contentRect?.width || 200, 200);
    const contentHeight = Math.max(contentRect?.height || 150, 150);
    const viewportWidth =
      typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportHeight =
      typeof window !== 'undefined' ? window.innerHeight : 768;
    const availableSpace = {
      top: triggerRect.top,
      right: viewportWidth - triggerRect.right,
      bottom: viewportHeight - triggerRect.bottom,
      left: triggerRect.left,
    };
    const placements =
      orientation === 'horizontal'
        ? [
            {
              placement: 'bottom' as const,
              space: availableSpace.bottom,
              fits: availableSpace.bottom >= contentHeight + 8,
              x: triggerRect.left,
              y: triggerRect.bottom + 8,
            },
            {
              placement: 'top' as const,
              space: availableSpace.top,
              fits: availableSpace.top >= contentHeight + 8,
              x: triggerRect.left,
              y: triggerRect.top - contentHeight - 8,
            },
            {
              placement: 'right' as const,
              space: availableSpace.right,
              fits: availableSpace.right >= contentWidth + 8,
              x: triggerRect.right + 8,
              y: triggerRect.top,
            },
            {
              placement: 'left' as const,
              space: availableSpace.left,
              fits: availableSpace.left >= contentWidth + 8,
              x: triggerRect.left - contentWidth - 8,
              y: triggerRect.top,
            },
          ]
        : [
            {
              placement: 'right' as const,
              space: availableSpace.right,
              fits: availableSpace.right >= contentWidth + 8,
              x: triggerRect.right + 8,
              y: triggerRect.top,
            },
            {
              placement: 'left' as const,
              space: availableSpace.left,
              fits: availableSpace.left >= contentWidth + 8,
              x: triggerRect.left - contentWidth - 8,
              y: triggerRect.top,
            },
            {
              placement: 'bottom' as const,
              space: availableSpace.bottom,
              fits: availableSpace.bottom >= contentHeight + 8,
              x: triggerRect.left,
              y: triggerRect.bottom + 8,
            },
            {
              placement: 'top' as const,
              space: availableSpace.top,
              fits: availableSpace.top >= contentHeight + 8,
              x: triggerRect.left,
              y: triggerRect.top - contentHeight - 8,
            },
          ];
    const fittingPlacement = placements.find((p) => p.fits);
    if (fittingPlacement) {
      return {
        x: fittingPlacement.x,
        y: fittingPlacement.y,
        placement: fittingPlacement.placement,
      };
    }
    const bestPlacement = placements.reduce((best, current) =>
      current.space > best.space ? current : best
    );
    let finalX = bestPlacement.x;
    let finalY = bestPlacement.y;
    if (finalX + contentWidth > viewportWidth) {
      finalX = viewportWidth - contentWidth - 8;
    }
    if (finalX < 8) {
      finalX = 8;
    }
    if (finalY + contentHeight > viewportHeight) {
      finalY = viewportHeight - contentHeight - 8;
    }
    if (finalY < 8) {
      finalY = 8;
    }
    return {
      x: finalX,
      y: finalY,
      placement: bestPlacement.placement,
    };
  };

  const [optimalPosition, setOptimalPosition] = useState({
    x: 0,
    y: 0,
    placement: orientation === 'horizontal' ? 'bottom' : 'right',
  });
  const lastPositionRef = useRef(optimalPosition);
  const isOpen = isMenuOpen(menuId);
  useIsomorphicLayoutEffect(() => {
    if (isOpen) {
      const next = computeMenuPosition();
      if (next) {
        lastPositionRef.current = next;
        setOptimalPosition(next);
      }
    }
  }, [isOpen, orientation, menuId, triggerRefs]);

  const livePosition = isOpen ? computeMenuPosition() : null;
  if (livePosition) {
    lastPositionRef.current = livePosition;
  }
  const activePosition = livePosition ?? lastPositionRef.current;

  const placementSide = (activePosition.placement || 'bottom') as OverlaySide;
  const popoverMotion = useMemo(
    () => getPopoverMotion(placementSide, 5),
    [placementSide]
  );
  const transformOrigin = useMemo(
    () => getPopoverTransformOrigin(placementSide, 'start'),
    [placementSide]
  );
  const positionStyles: React.CSSProperties = {
    position: 'fixed',
    left: activePosition.x,
    top: activePosition.y,
    zIndex: 1000,
    transformOrigin,
  };
  return (
    <Presence
      show={isOpen}
      enter={popoverMotion.enter}
      exit={popoverMotion.exit}
      unmountOnExit
    >
      <View
        ref={contentRef}
        id="menubar-content"
        role="menu"
        aria-hidden={!isOpen || undefined}
        data-state={isOpen ? 'open' : 'closed'}
        data-side={placementSide}
        minWidth="200px"
        backgroundColor="color-white"
        borderRadius={8}
        boxShadow="0px 4px 16px rgba(0, 0, 0, 0.14)"
        overflow="hidden"
        style={positionStyles}
        {...views?.content}
      >
        {children}
      </View>
    </Presence>
  );
};
export const MenubarItem: React.FC<MenubarItemProps> = ({
  children,
  icon,
  disabled = false,
  onClick,
  views,
}) => {
  const { size, disableMotion } = useMenubarContext();
  const { transition } = useComponentMotion(disableMotion);
  const handleClick = () => {
    if (disabled || !onClick) return;
    onClick();
  };
  return (
    <View
      role="menuitem"
      cursor={disabled ? 'not-allowed' : 'pointer'}
      userSelect="none"
      display="flex"
      alignItems="center"
      opacity={disabled ? 0.5 : 1}
      transition={transition('fast')}
      {...MenubarSizes[size]}
      _hover={!disabled ? MenubarItemStates.hover : {}}
      onClick={handleClick}
      {...views?.item}
    >
      {icon && (
        <View marginRight={8} {...views?.icon}>
          {icon}
        </View>
      )}
      {children}
    </View>
  );
};
export const MenubarSeparator: React.FC<MenubarSeparatorProps> = ({
  views,
}) => {
  return (
    <View
      role="separator"
      height="1px"
      backgroundColor="color-gray-200"
      margin="4px 0"
      {...views?.separator}
    />
  );
};
export const MenubarView: React.FC<
  {
    items: MenubarItemType[];
    orientation: Orientation;
    size: Size;
    variant: Variant;
    views?: any;
  } & ViewProps
> = ({ items, orientation, size, variant, views, themeMode: elementMode }) => {
  return (
    <MenubarRoot
      orientation={orientation}
      size={size}
      variant={variant}
      views={views}
    >
      {items.map((item) => (
        <MenubarMenu
          key={item.id}
          id={item.id}
          disabled={item.disabled}
          views={views}
        >
          <MenubarTrigger menuId={item.id} views={views}>
            {item.icon && (
              <View marginRight={8} {...views?.icon}>
                {item.icon}
              </View>
            )}
            {item.label}
          </MenubarTrigger>
          {item.items && item.items.length > 0 && (
            <MenubarContent menuId={item.id} views={views}>
              {item.items.map((subItem, index) => {
                if (subItem.separator) {
                  return (
                    <MenubarSeparator
                      key={`separator-${index}`}
                      views={views}
                    />
                  );
                }
                return (
                  <MenubarItem
                    key={subItem.id}
                    id={subItem.id}
                    icon={subItem.icon}
                    disabled={subItem.disabled}
                    onClick={subItem.onClick}
                    views={views}
                  >
                    {subItem.label}
                  </MenubarItem>
                );
              })}
            </MenubarContent>
          )}
        </MenubarMenu>
      ))}
    </MenubarRoot>
  );
};
