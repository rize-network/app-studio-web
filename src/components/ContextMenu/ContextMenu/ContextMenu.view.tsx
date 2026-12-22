import React, {
  createContext,
  useContext,
  useRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react';
import { Presence, View, ViewProps } from 'app-studio';
import {
  ContextMenuContextType,
  Size,
  Variant,
  ContextMenuItem as ContextMenuItemType,
} from './ContextMenu.type';
import {
  ContextMenuTriggerProps,
  ContextMenuContentProps,
  ContextMenuItemProps,
  ContextMenuDividerProps,
  ContextMenuSeparatorProps,
} from './ContextMenu.props';
import {
  ContextMenuSizes,
  ContextMenuVariants,
  ContextMenuItemStates,
} from './ContextMenu.style';
import { ChevronIcon } from '../../Icon/Icon';
import {
  getPopoverMotion,
  getPopoverTransformOrigin,
  OverlayAlign,
  OverlaySide,
} from 'src/design-system/motion';
import {
  handleMenuKey,
  MenuFocus,
  useOpenedLater,
} from 'src/design-system/menuKeyboard';
import { holdsItem, Submenu } from '../../DropdownMenu/DropdownMenu/Submenu';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Initializes the React Context for the Context Menu, providing default values for its state and functions. This context enables descendant components to access and update the menu's open/close state, position, active submenu, and other shared properties.
const ContextMenuContext = createContext<ContextMenuContextType>({
  isOpen: false,
  setIsOpen: () => {},
  position: { x: 0, y: 0 },
  setPosition: () => {},
  activeSubmenuId: null,
  setActiveSubmenuId: () => {},
  size: 'md',
  variant: 'default',
  triggerRef: { current: null },
  contentRef: { current: null },
  contentId: 'contextmenu-content',
  closeMenu: () => {},
  openMenu: () => {},
});
// Provides the ContextMenuContext to its children, making the context's `value` (which contains menu state and actions) available throughout the component tree. This is essential for managing the global state of the context menu.
export const ContextMenuProvider: React.FC<{
  children: React.ReactNode;
  value: ContextMenuContextType;
}> = ({ children, value }) => {
  return (
    <ContextMenuContext.Provider value={value}>
      {children}
    </ContextMenuContext.Provider>
  );
};
export const useContextMenuContext = () => {
  const context = useContext(ContextMenuContext);
  if (!context) {
    throw new Error(
      'useContextMenuContext must be used within a ContextMenuProvider'
    );
  }
  return context;
};
export const ContextMenuTrigger: React.FC<ContextMenuTriggerProps> = ({
  children,
  disableNativeContextMenu = true,
  asChild = false,
  isDisabled = false,
  views,
  ...props
}) => {
  const { triggerRef, contentId, openMenu, setIsOpen, setPosition } =
    useContextMenuContext();
  const handleContextMenu = (e: React.MouseEvent) => {
    if (isDisabled) return;
    if (disableNativeContextMenu) {
      e.preventDefault();
    }
    if (openMenu) {
      openMenu(e);
    } else {
      setPosition({ x: e.clientX, y: e.clientY });
      setIsOpen(true);
    }
  };
  const triggerProps = {
    ref: triggerRef as any,
    onContextMenu: handleContextMenu,
    'aria-controls': contentId,
    'aria-haspopup': 'menu' as const,
    'data-disabled': isDisabled ? '' : undefined,
    ...(asChild &&
      React.isValidElement<{ isDisabled?: boolean }>(children) &&
      children.props.isDisabled === undefined && { isDisabled }),
    ...views?.container,
    ...props,
  };
  if (asChild && React.isValidElement<Record<string, unknown>>(children)) {
    const child = React.Children.only(children);
    return React.cloneElement(child, { ...triggerProps, ...child.props });
  }
  return <View {...triggerProps}>{children}</View>;
};
export const ContextMenuContent: React.FC<ContextMenuContentProps> = ({
  items,
  children,
  position,
  side = 'bottom',
  align = 'start',
  views,
  style,
  ...props
}) => {
  const {
    isOpen,
    position: contextPosition,
    contentRef,
    contentId,
    variant,
    closeMenu,
  } = useContextMenuContext();
  const menuRef = useRef<HTMLDivElement>(null);
  const ref = contentRef || menuRef;
  const openedLater = useOpenedLater(isOpen);
  const targetPos = position || contextPosition;
  const [menuPosition, setMenuPosition] = useState(targetPos);
  const lastTargetRef = useRef(targetPos);

  // Sync to fresh pointer coordinates before the first entering frame so reopening
  // at a new location never flashes at the previous click position.
  const isNewTarget =
    isOpen &&
    (lastTargetRef.current.x !== targetPos.x ||
      lastTargetRef.current.y !== targetPos.y);
  const resolvedPos = isNewTarget ? targetPos : menuPosition;

  useIsomorphicLayoutEffect(() => {
    if (!isOpen) return;
    const pos = position || contextPosition;
    lastTargetRef.current = pos;
    const menuWidth = ref.current?.offsetWidth ?? 0;
    const menuHeight = ref.current?.offsetHeight ?? 0;
    const viewportWidth =
      typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportHeight =
      typeof window !== 'undefined' ? window.innerHeight : 768;
    let finalX = pos.x;
    let finalY = pos.y;
    if (menuWidth > 0 && finalX + menuWidth > viewportWidth) {
      finalX = viewportWidth - menuWidth - 8;
    }
    if (finalX < 8 && pos.x > 0) {
      finalX = 8;
    }
    if (menuHeight > 0 && finalY + menuHeight > viewportHeight) {
      finalY = viewportHeight - menuHeight - 8;
    }
    if (finalY < 8 && pos.y > 0) {
      finalY = 8;
    }
    setMenuPosition({ x: finalX, y: finalY });
  }, [isOpen, contextPosition, position, side, align, ref]);

  const placementSide = side as OverlaySide;
  const popoverMotion = useMemo(
    () => getPopoverMotion(placementSide, 4),
    [placementSide]
  );
  const transformOrigin = useMemo(
    () => getPopoverTransformOrigin(placementSide, align as OverlayAlign),
    [placementSide, align]
  );

  const positionStyles: React.CSSProperties = {
    position: 'fixed',
    top: `${resolvedPos.y}px`,
    left: `${resolvedPos.x}px`,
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
        id={contentId || 'context-menu'}
        ref={ref}
        role="menu"
        aria-hidden={!isOpen || undefined}
        data-state={isOpen ? 'open' : 'closed'}
        data-side={placementSide}
        tabIndex={-1}
        outline="none"
        padding={4}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) =>
          handleMenuKey(event, { onClose: () => closeMenu?.() })
        }
        borderRadius={8}
        boxShadow="0px 4px 16px rgba(0, 0, 0, 0.14)"
        style={{ ...positionStyles, ...style }}
        {...ContextMenuVariants[variant]}
        {...views?.menu}
        {...views?.content}
        {...props}
      >
        <MenuFocus menu={ref} isOpen={isOpen} enabled={openedLater} />
        {items && <ContextMenuItems items={items} views={views} />}
        {children}
      </View>
    </Presence>
  );
};
/** An item described by data, with its submenu if it has one. */
const ContextMenuDataItem: React.FC<
  ViewProps & {
    item: ContextMenuItemType;
    parentId?: string | null;
    isDisabled?: boolean;
    views?: ContextMenuItemProps['views'] & ContextMenuContentProps['views'];
  }
> = ({ item, parentId = null, isDisabled, views, ...props }) => {
  const { activeSubmenuId, setActiveSubmenuId, size, variant, closeMenu } =
    useContextMenuContext();
  const itemRef = useRef<HTMLDivElement>(null);
  const hasSubmenu = Boolean(item.items?.length);
  const disabled = item.disabled || isDisabled;
  const isSubmenuOpen =
    hasSubmenu && !disabled && holdsItem(item, activeSubmenuId);
  const handleClick = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (disabled) return;
    if (hasSubmenu) {
      setActiveSubmenuId(item.id);
    } else {
      item.onClick?.();
      closeMenu?.();
    }
  };
  return (
    <View
      ref={itemRef}
      role="menuitem"
      tabIndex={-1}
      display="flex"
      alignItems="center"
      cursor={disabled ? 'not-allowed' : 'pointer'}
      opacity={disabled ? 0.5 : 1}
      position="relative"
      borderRadius={5}
      outline="none"
      aria-disabled={disabled || undefined}
      aria-haspopup={hasSubmenu ? 'menu' : undefined}
      aria-expanded={hasSubmenu ? isSubmenuOpen : undefined}
      data-disabled={disabled ? '' : undefined}
      {...ContextMenuSizes[size]}
      backgroundColor={isSubmenuOpen ? 'color-gray-100' : 'transparent'}
      _hover={!disabled ? ContextMenuItemStates.hover : {}}
      _focus={!disabled ? ContextMenuItemStates.hover : {}}
      // Another item closes the submenu that was open.
      onMouseEnter={() =>
        setActiveSubmenuId(hasSubmenu && !disabled ? item.id : parentId)
      }
      onClick={handleClick}
      {...views?.item}
      {...props}
    >
      {item.icon && (
        <View marginRight={8} {...views?.icon}>
          {item.icon}
        </View>
      )}
      <View flexGrow={1}>{item.label}</View>
      {hasSubmenu && (
        <View marginLeft={8} {...views?.submenuIndicator}>
          <ChevronIcon
            orientation="right"
            widthHeight={16}
            color="currentColor"
            filled={true}
          />
        </View>
      )}
      {isSubmenuOpen && (
        <Submenu
          aria-label={item.label}
          onClose={() => closeMenu?.()}
          onBack={() => {
            setActiveSubmenuId(parentId);
            itemRef.current?.focus({ preventScroll: true });
          }}
          {...ContextMenuVariants[variant]}
          {...views?.menu}
          {...views?.content}
        >
          <ContextMenuItems
            items={item.items ?? []}
            parentId={item.id}
            views={views}
          />
        </Submenu>
      )}
    </View>
  );
};
const ContextMenuItems: React.FC<{
  items: ContextMenuItemType[];
  parentId?: string | null;
  views?: ContextMenuContentProps['views'];
}> = ({ items, parentId, views }) => (
  <>
    {items.map((item, index) =>
      item.divider ? (
        <ContextMenuDivider key={`divider-${index}`} views={views} />
      ) : (
        <ContextMenuDataItem
          key={item.id}
          item={item}
          parentId={parentId}
          views={views}
        />
      )
    )}
  </>
);
export const ContextMenuItem: React.FC<ContextMenuItemProps> = ({
  item,
  children,
  onSelect,
  isDisabled = false,
  views,
  variant,
  shape,
  isLoading,
  loaderProps,
  loaderPosition,
  icon,
  iconPosition,
  isFilled,
  isAuto,
  isIconRounded,
  isHovered,
  shadow,
  ariaLabel,
  animation,
  textColor,
  reversed,
  borderMovingDuration,
  borderMovingGradientColors,
  animatedStrokeAccentColor,
  animatedStrokeTextColor,
  to,
  isExternal,
  config,
  ...props
}) => {
  const { size, closeMenu } = useContextMenuContext();
  if (item)
    return (
      <ContextMenuDataItem
        item={item}
        isDisabled={isDisabled}
        views={views}
        {...props}
      />
    );
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!isDisabled) {
      onSelect?.(event);
      if (closeMenu) closeMenu();
    }
  };
  // When the item is a link (`to`), render it as a real anchor; `isExternal`
  // opens it in a new tab with the safe rel pairing.
  const linkProps = to
    ? {
        as: 'a',
        href: to,
        color: 'inherit',
        textDecoration: 'none',
        ...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
      }
    : {};
  return (
    <View
      role="menuitem"
      tabIndex={-1}
      borderRadius={5}
      outline="none"
      onClick={handleClick}
      cursor={isDisabled ? 'not-allowed' : 'pointer'}
      opacity={isDisabled ? 0.5 : 1}
      aria-disabled={isDisabled}
      data-disabled={isDisabled ? '' : undefined}
      {...ContextMenuSizes[size]}
      _hover={!isDisabled ? ContextMenuItemStates.hover : {}}
      _focus={!isDisabled ? ContextMenuItemStates.hover : {}}
      {...linkProps}
      {...views?.item}
      {...props}
    >
      {children}
    </View>
  );
};
export const ContextMenuDivider: React.FC<ContextMenuDividerProps> = ({
  views,
  ...props
}) => {
  return (
    <View
      height="1px"
      backgroundColor="color-gray-200"
      margin="4px 0"
      role="separator"
      aria-orientation="horizontal"
      {...views?.divider}
      {...props}
    />
  );
};
export const ContextMenuSeparator: React.FC<ContextMenuSeparatorProps> = ({
  views,
  ...props
}) => {
  return (
    <View
      height="1px"
      backgroundColor="color-gray-200"
      margin="4px 0"
      role="separator"
      aria-orientation="horizontal"
      {...views?.separator}
      {...props}
    />
  );
};
export const ContextMenuView: React.FC<
  {
    children: React.ReactNode;
    items?: ContextMenuItemType[];
    size?: Size;
    variant?: Variant;
    disableNativeContextMenu?: boolean;
    views?: any;

    onOpenChange?: (isOpen: boolean) => void;
  } & ViewProps
> = ({
  children,
  items,
  size = 'md',
  variant = 'default',
  disableNativeContextMenu = true,
  views,
  themeMode: elementMode,
  onOpenChange,
  ...props
}) => {
  if (!items || items.length === 0) {
    return <>{children}</>;
  }
  return (
    <>
      <ContextMenuTrigger
        disableNativeContextMenu={disableNativeContextMenu}
        views={views}
        {...props}
      >
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent items={items} views={views} />
    </>
  );
};
