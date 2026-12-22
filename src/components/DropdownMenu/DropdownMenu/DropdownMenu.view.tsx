import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
} from 'react';
import { Presence, View, ViewProps, useElementPosition } from 'app-studio';
import {
  DropdownMenuContextType,
  DropdownMenuItem as DropdownMenuItemType,
  Position,
  Alignment,
} from './DropdownMenu.type';
import {
  DropdownMenuTriggerProps,
  DropdownMenuContentProps,
  DropdownMenuItemProps,
  DropdownMenuDividerProps,
} from './DropdownMenu.props';
import {
  DropdownMenuSizes,
  DropdownMenuVariants,
  DropdownMenuItemStates,
} from './DropdownMenu.style';
import { ChevronIcon } from '../../Icon/Icon';
import {
  getPopoverMotion,
  getPopoverTransformOrigin,
  OverlayAlign,
  OverlaySide,
  useComponentMotion,
} from 'src/design-system/motion';
import {
  focusEdge,
  handleMenuKey,
  menuControl,
  MenuFocus,
  useOpenedLater,
} from 'src/design-system/menuKeyboard';
import { holdsItem, Submenu } from './Submenu';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Initializes the React Context for managing the dropdown menu's state, providing default values for properties like `isOpen`, `activeSubmenuId`, `size`, `variant`, and a reference to the trigger element.
const DropdownMenuContext = createContext<DropdownMenuContextType>({
  isOpen: false,
  setIsOpen: () => {},
  activeSubmenuId: null,
  setActiveSubmenuId: () => {},
  size: 'md',
  variant: 'default',
  triggerRef: { current: null },
});
// A React functional component that serves as the provider for the `DropdownMenuContext`, making the dropdown state and functions available to all its children.
export const DropdownMenuProvider: React.FC<{
  children: React.ReactNode;
  value: DropdownMenuContextType;
}> = ({ children, value }) => {
  return (
    <DropdownMenuContext.Provider value={value}>
      {children}
    </DropdownMenuContext.Provider>
  );
};
export const useDropdownMenuContext = () => {
  const context = useContext(DropdownMenuContext);
  if (!context) {
    throw new Error(
      'useDropdownMenuContext must be used within a DropdownMenuProvider'
    );
  }
  return context;
};
export const DropdownMenuTrigger: React.FC<DropdownMenuTriggerProps> = ({
  children,
  views,
  ...props
}) => {
  const { isOpen, setIsOpen, triggerRef, menuId } = useDropdownMenuContext();
  // The button inside says what it opens. Without one, this element is the button.
  const [isButton, setIsButton] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const control = menuControl(triggerRef.current);
    setIsButton(control === triggerRef.current);
    if (!control || control === triggerRef.current) return;
    control.setAttribute('aria-haspopup', 'menu');
    control.setAttribute('aria-expanded', String(isOpen));
    if (isOpen && menuId) control.setAttribute('aria-controls', menuId);
    else control.removeAttribute('aria-controls');
  });
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };
  const handleKeyDown = (event: React.KeyboardEvent) => {
    const opens = event.key === 'ArrowDown' || event.key === 'ArrowUp';
    const presses = isButton && (event.key === 'Enter' || event.key === ' ');
    if (event.defaultPrevented || (!opens && !presses)) return;
    event.preventDefault();
    if (isOpen) {
      if (menuId)
        focusEdge(document.getElementById(menuId), event.key === 'ArrowUp');
    } else setIsOpen(true);
  };
  return (
    <View
      ref={triggerRef}
      {...(isButton
        ? {
            role: 'button',
            tabIndex: 0,
            'aria-haspopup': 'menu',
            'aria-expanded': isOpen,
            'aria-controls': isOpen ? menuId : undefined,
          }
        : {})}
      data-state={isOpen ? 'open' : 'closed'}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      cursor="pointer"
      position="relative"
      display="inline-block"
      {...views?.container}
      {...props}
    >
      {children}
    </View>
  );
};
export const DropdownMenuContent: React.FC<DropdownMenuContentProps> = ({
  items,
  side = 'bottom',
  align = 'start',
  views,
  ...props
}) => {
  const { isOpen, setIsOpen, setActiveSubmenuId, variant, triggerRef, menuId } =
    useDropdownMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const openedLater = useOpenedLater(isOpen);
  const close = () => {
    setIsOpen(false);
    setActiveSubmenuId(null);
  };
  const { ref: positionRef, relation } = useElementPosition({
    trackChanges: true,
    trackOnHover: true,
    trackOnScroll: true,
    trackOnResize: true,
  });
  const computePosition = () => {
    if (!triggerRef.current) return null;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const viewportW = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportH = typeof window !== 'undefined' ? window.innerHeight : 768;
    const menuH = contentRef.current?.offsetHeight || 160;
    const menuW = contentRef.current?.offsetWidth || 180;
    let placement = side;
    if (
      side === 'bottom' &&
      viewportH - triggerRect.bottom < menuH + 12 &&
      triggerRect.top > viewportH - triggerRect.bottom
    ) {
      placement = 'top';
    } else if (
      side === 'top' &&
      triggerRect.top < menuH + 12 &&
      viewportH - triggerRect.bottom > triggerRect.top
    ) {
      placement = 'bottom';
    } else if (
      side === 'right' &&
      viewportW - triggerRect.right < menuW + 12 &&
      triggerRect.left > viewportW - triggerRect.right
    ) {
      placement = 'left';
    } else if (
      side === 'left' &&
      triggerRect.left < menuW + 12 &&
      viewportW - triggerRect.right > triggerRect.left
    ) {
      placement = 'right';
    }
    let x = 0;
    let y = 0;
    switch (placement) {
      case 'bottom':
        x =
          align === 'start'
            ? triggerRect.left
            : align === 'end'
            ? triggerRect.right
            : triggerRect.left + triggerRect.width / 2;
        y = triggerRect.bottom + 8;
        break;
      case 'top':
        x =
          align === 'start'
            ? triggerRect.left
            : align === 'end'
            ? triggerRect.right
            : triggerRect.left + triggerRect.width / 2;
        y = triggerRect.top - 8;
        break;
      case 'right':
        x = triggerRect.right + 8;
        y =
          align === 'start'
            ? triggerRect.top
            : align === 'end'
            ? triggerRect.bottom
            : triggerRect.top + triggerRect.height / 2;
        break;
      case 'left':
        x = triggerRect.left - 8;
        y =
          align === 'start'
            ? triggerRect.top
            : align === 'end'
            ? triggerRect.bottom
            : triggerRect.top + triggerRect.height / 2;
        break;
    }
    return { x, y, placement, positioned: true };
  };

  const [optimalPosition, setOptimalPosition] = useState({
    x: 0,
    y: 0,
    placement: side,
    positioned: false,
  });
  const lastPositionRef = useRef(optimalPosition);
  useEffect(() => {
    if (triggerRef.current && positionRef) {
      (positionRef as any).current = triggerRef.current;
    }
  }, [triggerRef, positionRef, isOpen]);
  useIsomorphicLayoutEffect(() => {
    if (isOpen) {
      const next = computePosition();
      if (next) {
        lastPositionRef.current = next;
        setOptimalPosition(next);
      }
    }
  }, [isOpen, side, align, triggerRef, relation]);

  // Resolve coordinates synchronously on first open frame to avoid a (0,0) flash,
  // and keep the last measured anchor locked during Presence exit transitions.
  const livePosition = isOpen ? computePosition() : null;
  if (livePosition) {
    lastPositionRef.current = livePosition;
  }
  const activePosition = livePosition ?? lastPositionRef.current;

  const placementSide = (activePosition.placement || side) as OverlaySide;
  const popoverMotion = useMemo(
    () => getPopoverMotion(placementSide, 5),
    [placementSide]
  );
  const transformOrigin = useMemo(
    () => getPopoverTransformOrigin(placementSide, align as OverlayAlign),
    [placementSide, align]
  );

  const getPositionStyles = (): React.CSSProperties => {
    const baseStyles: React.CSSProperties = {
      position: 'fixed',
      left: activePosition.x,
      top: activePosition.y,
      zIndex: 1000,
      transformOrigin,
    };
    const tx =
      activePosition.placement === 'left'
        ? '-100%'
        : activePosition.placement === 'right'
        ? '0%'
        : align === 'center'
        ? '-50%'
        : align === 'end'
        ? '-100%'
        : '0%';
    const ty =
      activePosition.placement === 'top'
        ? '-100%'
        : activePosition.placement === 'bottom'
        ? '0%'
        : align === 'center'
        ? '-50%'
        : align === 'end'
        ? '-100%'
        : '0%';
    if (tx !== '0%' || ty !== '0%') {
      return { ...baseStyles, transform: `translate(${tx}, ${ty})` };
    }
    return baseStyles;
  };
  const positionStyles = getPositionStyles();
  return (
    <Presence
      show={isOpen}
      enter={popoverMotion.enter}
      exit={popoverMotion.exit}
      unmountOnExit
    >
      <View
        ref={contentRef}
        id={menuId}
        role="menu"
        tabIndex={-1}
        outline="none"
        padding={4}
        onKeyDown={(event: React.KeyboardEvent<HTMLElement>) =>
          handleMenuKey(event, { onClose: close })
        }
        aria-hidden={!isOpen || undefined}
        data-state={isOpen ? 'open' : 'closed'}
        data-side={placementSide}
        borderRadius={8}
        boxShadow="0px 4px 16px rgba(0, 0, 0, 0.14)"
        style={positionStyles}
        {...DropdownMenuVariants[variant]}
        {...views?.menu}
        {...props}
      >
        <MenuFocus
          menu={contentRef}
          isOpen={isOpen}
          enabled={openedLater}
          trigger={triggerRef}
        />
        <DropdownMenuItems items={items} views={views} />
      </View>
    </Presence>
  );
};
export const DropdownMenuItem: React.FC<DropdownMenuItemProps> = ({
  item,
  parentId = null,
  views,
  ...props
}) => {
  const { setIsOpen, activeSubmenuId, setActiveSubmenuId, size, variant } =
    useDropdownMenuContext();
  const { transition } = useComponentMotion();
  const hasSubmenu = Boolean(item.items?.length);
  const isSubmenuOpen =
    hasSubmenu && !item.disabled && holdsItem(item, activeSubmenuId);
  const itemRef = useRef<HTMLDivElement>(null);
  const close = () => {
    setIsOpen(false);
    setActiveSubmenuId(null);
  };
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.disabled) return;
    if (hasSubmenu) {
      setActiveSubmenuId(item.id);
    } else {
      item.onClick?.();
      close();
    }
  };
  return (
    <View
      ref={itemRef}
      role="menuitem"
      tabIndex={-1}
      aria-disabled={item.disabled || undefined}
      aria-haspopup={hasSubmenu ? 'menu' : undefined}
      aria-expanded={hasSubmenu ? isSubmenuOpen : undefined}
      display="flex"
      alignItems="center"
      cursor={item.disabled ? 'not-allowed' : 'pointer'}
      opacity={item.disabled ? 0.5 : 1}
      position="relative"
      borderRadius={5}
      outline="none"
      transition={transition('fast')}
      {...DropdownMenuSizes[size]}
      backgroundColor={isSubmenuOpen ? 'color-gray-100' : 'transparent'}
      _hover={!item.disabled ? DropdownMenuItemStates.hover : {}}
      _focus={!item.disabled ? DropdownMenuItemStates.hover : {}}
      // Another item closes the submenu that was open.
      onMouseEnter={() =>
        setActiveSubmenuId(hasSubmenu && !item.disabled ? item.id : parentId)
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
          onClose={close}
          onBack={() => {
            setActiveSubmenuId(parentId);
            itemRef.current?.focus({ preventScroll: true });
          }}
          {...DropdownMenuVariants[variant]}
          {...views?.menu}
          {...views?.submenu}
        >
          <DropdownMenuItems
            items={item.items ?? []}
            parentId={item.id}
            views={views}
          />
        </Submenu>
      )}
    </View>
  );
};
const DropdownMenuItems: React.FC<{
  items: DropdownMenuItemType[];
  parentId?: string | null;
  views?: DropdownMenuContentProps['views'];
}> = ({ items, parentId, views }) => (
  <>
    {items.map((item, index) =>
      item.divider ? (
        <DropdownMenuDivider key={`divider-${index}`} views={views} />
      ) : (
        <DropdownMenuItem
          key={item.id}
          item={item}
          parentId={parentId}
          views={views}
        />
      )
    )}
  </>
);
export const DropdownMenuDivider: React.FC<DropdownMenuDividerProps> = ({
  views,
  ...props
}) => {
  return (
    <View
      role="separator"
      height="1px"
      backgroundColor="color-gray-200"
      margin="4px 0"
      {...views?.divider}
      {...props}
    />
  );
};
export const DropdownMenuView: React.FC<
  {
    trigger: React.ReactNode;
    items: DropdownMenuItemType[];
    side?: Position;
    align?: Alignment;
    views?: any;
  } & ViewProps
> = ({
  trigger,
  items,
  side = 'bottom',
  align = 'start',
  views,
  themeMode: elementMode,
  ...props
}) => {
  return (
    <View
      position="relative"
      display="inline-block"
      {...views?.container}
      {...props}
    >
      <DropdownMenuTrigger views={views}>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent
        items={items}
        side={side}
        align={align}
        views={views}
      />
    </View>
  );
};
