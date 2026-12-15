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
  const { isOpen, setIsOpen, triggerRef } = useDropdownMenuContext();
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
  };
  return (
    <View
      ref={triggerRef}
      id="dropdown-trigger"
      aria-expanded={isOpen}
      data-state={isOpen ? 'open' : 'closed'}
      onClick={handleClick}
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
  const { isOpen, variant, triggerRef } = useDropdownMenuContext();
  const contentRef = useRef<HTMLDivElement>(null);
  const { ref: positionRef, relation } = useElementPosition({
    trackChanges: true,
    trackOnHover: true,
    trackOnScroll: true,
    trackOnResize: true,
  });
  const computePosition = () => {
    if (!triggerRef.current) return null;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const viewportW =
      typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportH =
      typeof window !== 'undefined' ? window.innerHeight : 768;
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
        id="dropdown-menu"
        role="menu"
        aria-hidden={!isOpen || undefined}
        data-state={isOpen ? 'open' : 'closed'}
        data-side={placementSide}
        borderRadius={8}
        boxShadow="0px 4px 16px rgba(0, 0, 0, 0.14)"
        overflow="hidden"
        style={positionStyles}
        {...DropdownMenuVariants[variant]}
        {...views?.menu}
        {...props}
      >
        {items.map((item, index) => {
          if (item.divider) {
            return (
              <DropdownMenuDivider key={`divider-${index}`} views={views} />
            );
          }
          return <DropdownMenuItem key={item.id} item={item} views={views} />;
        })}
      </View>
    </Presence>
  );
};
export const DropdownMenuItem: React.FC<DropdownMenuItemProps> = ({
  item,
  views,
  ...props
}) => {
  const { setIsOpen, activeSubmenuId, setActiveSubmenuId, size } =
    useDropdownMenuContext();
  const { transition } = useComponentMotion();
  const [isHovered, setIsHovered] = useState(false);
  const hasSubmenu = item.items && item.items.length > 0;
  const isSubmenuActive = activeSubmenuId === item.id;
  const itemRef = useRef<HTMLDivElement>(null);
  const handleMouseEnter = () => {
    setIsHovered(true);
    if (hasSubmenu) {
      setActiveSubmenuId(item.id);
    }
  };
  const handleMouseLeave = () => {
    setIsHovered(false);
  };
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (item.disabled) return;
    if (!hasSubmenu && item.onClick) {
      item.onClick();
      setIsOpen(false);
    }
  };
  return (
    <View
      ref={itemRef}
      role={views?.item?.as === 'button' ? undefined : 'menuitem'}
      display="flex"
      alignItems="center"
      cursor={item.disabled ? 'not-allowed' : 'pointer'}
      opacity={item.disabled ? 0.5 : 1}
      position="relative"
      transition={transition('fast')}
      {...DropdownMenuSizes[size]}
      _hover={!item.disabled ? DropdownMenuItemStates.hover : {}}
      backgroundColor={
        isHovered && !item.disabled ? 'color-gray-100' : 'transparent'
      }
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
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
      {isSubmenuActive && hasSubmenu && (
        <DropdownMenuContent
          items={item.items || []}
          side="right"
          align="start"
          views={views}
        />
      )}
    </View>
  );
};
export const DropdownMenuDivider: React.FC<DropdownMenuDividerProps> = ({
  views,
  ...props
}) => {
  return (
    <View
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
