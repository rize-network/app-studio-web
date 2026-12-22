import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
} from 'react';
import { View, ViewProps, Horizontal, Vertical, Presence } from 'app-studio';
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
import {
  focusEdge,
  handleMenuKey,
  menuItems,
  MenuFocus,
  useOpenedLater,
} from '../../../design-system/menuKeyboard';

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
  const { activeMenuId, disableMotion, openMenuId, setOpenMenuId } =
    useMenubarContext();
  const barRef = useRef<HTMLElement>(null);
  // One stop for the Tab key: the menu used last, or the first one.
  useEffect(() => {
    if (!barRef.current) return;
    const triggers = menuItems(barRef.current);
    const stop =
      triggers.find((item) => item.dataset.menu === activeMenuId) ??
      triggers[0];
    triggers.forEach((item) => {
      item.tabIndex = item === stop ? 0 : -1;
    });
  });
  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const triggers = menuItems(event.currentTarget);
    const at = triggers.findIndex((item) => item === document.activeElement);
    if (event.defaultPrevented || at < 0) return;
    const [before, after, open] =
      orientation === 'horizontal'
        ? ['ArrowLeft', 'ArrowRight', 'ArrowDown']
        : ['ArrowUp', 'ArrowDown', 'ArrowRight'];
    const next =
      event.key === before
        ? triggers.at(at - 1)
        : event.key === after
        ? triggers[(at + 1) % triggers.length]
        : event.key === 'Home'
        ? triggers[0]
        : event.key === 'End'
        ? triggers.at(-1)
        : undefined;
    if (next) {
      next.focus({ preventScroll: true });
      if (openMenuId) setOpenMenuId(next.dataset.menu ?? null);
    } else if ([open, 'Enter', ' '].includes(event.key)) {
      if (triggers[at].getAttribute('aria-expanded') === 'true')
        focusEdge(triggers[at].parentElement!.querySelector('[role="menu"]'));
      else triggers[at].click();
    } else return;
    event.preventDefault();
  };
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
        ref={barRef}
        role="menubar"
        aria-orientation={orientation}
        onKeyDown={handleKeyDown}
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
    <Container role="none" position="relative" {...views?.menu}>
      {React.Children.map(children, (child) => {
        if (React.isValidElement<Record<string, unknown>>(child)) {
          return React.cloneElement(child, {
            ...child.props,
            menuId: id,
            ...(disabled ? { disabled } : {}),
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
  hasMenu = true,
  onClick,
  views,
}) => {
  const {
    activeMenuId,
    setActiveMenuId,
    openMenuId,
    setOpenMenuId,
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
    onClick?.();
    if (hasMenu) toggleMenu(menuId);
    else setOpenMenuId(null);
  };
  // Once a menu is open, the pointer opens the ones it goes over.
  const handleMouseEnter = () => {
    if (disabled || !openMenuId || openMenuId === menuId) return;
    setActiveMenuId(menuId);
    setOpenMenuId(hasMenu ? menuId : null);
  };
  return (
    <View
      ref={triggerRef}
      data-menu={menuId}
      role="menuitem"
      aria-haspopup={hasMenu ? 'menu' : undefined}
      aria-expanded={hasMenu ? isOpen : undefined}
      aria-disabled={disabled || undefined}
      tabIndex={-1}
      _focusVisible={{ outline: '2px solid', outlineOffset: '-2px' }}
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
      onMouseEnter={handleMouseEnter}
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
  const { isMenuOpen, orientation, triggerRefs, setOpenMenuId } =
    useMenubarContext();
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
  const trigger = useMemo(
    () => ({
      get current() {
        return triggerRefs.current[menuId] ?? null;
      },
    }),
    [menuId, triggerRefs]
  );
  const openedLater = useOpenedLater(isOpen);
  // The arrows go on to the menu beside, and open it.
  const goBeside = (step: 1 | -1) => {
    const bar = contentRef.current?.closest('[role="menubar"]');
    if (!bar || !trigger.current) return;
    const triggers = menuItems(bar);
    const next = triggers.at(
      (triggers.indexOf(trigger.current) + step) % triggers.length
    );
    next?.focus({ preventScroll: true });
    setOpenMenuId(next?.dataset.menu ?? null);
  };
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
        role="menu"
        tabIndex={-1}
        outline="none"
        padding={4}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) =>
          handleMenuKey(event, {
            onClose: () => setOpenMenuId(null),
            onSibling: orientation === 'horizontal' ? goBeside : undefined,
            onBack:
              orientation === 'horizontal'
                ? undefined
                : () => setOpenMenuId(null),
          })
        }
        aria-hidden={!isOpen || undefined}
        data-state={isOpen ? 'open' : 'closed'}
        data-side={placementSide}
        minWidth="200px"
        backgroundColor="color-white"
        borderRadius={8}
        boxShadow="0px 4px 16px rgba(0, 0, 0, 0.14)"
        style={positionStyles}
        {...views?.content}
      >
        <MenuFocus
          menu={contentRef}
          isOpen={isOpen}
          enabled={openedLater}
          trigger={trigger}
        />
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
  const { size, disableMotion, setOpenMenuId } = useMenubarContext();
  const { transition } = useComponentMotion(disableMotion);
  const handleClick = () => {
    if (disabled) return;
    onClick?.();
    setOpenMenuId(null);
  };
  return (
    <View
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      borderRadius={5}
      outline="none"
      _focus={!disabled ? MenubarItemStates.hover : {}}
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
          <MenubarTrigger
            menuId={item.id}
            hasMenu={Boolean(item.items?.length)}
            onClick={item.onClick}
            views={views}
          >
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
