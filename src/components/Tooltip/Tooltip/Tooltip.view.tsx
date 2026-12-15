import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
} from 'react';
import {
  Presence,
  View,
  Text,
  ViewProps,
  useElementPosition,
} from 'app-studio';
import {
  TooltipContextType,
  Position,
  Alignment,
  TooltipStyles,
} from './Tooltip.type';
import { TooltipTriggerProps, TooltipContentProps } from './Tooltip.props';
import { TooltipSizes, TooltipVariants, getArrowStyles } from './Tooltip.style';
import {
  getPopoverMotion,
  getPopoverTransformOrigin,
  OverlayAlign,
  OverlaySide,
} from 'src/design-system/motion';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

// Initializes the React Context for the Tooltip, providing a way to share the tooltip's state and functions (open/close, refs, IDs) across its child components.
const TooltipContext = createContext<TooltipContextType>({
  isOpen: false,
  openTooltip: () => {},
  closeTooltip: () => {},
  triggerRef: { current: null },
  contentRef: { current: null },
  contentId: '',
  triggerId: '',
});
// A custom hook to easily access the Tooltip context, allowing child components to consume the shared tooltip state and actions.
export const useTooltipContext = () => useContext(TooltipContext);
// The provider component for the TooltipContext, responsible for making the tooltip's state and functions available to all nested components.
export const TooltipProvider: React.FC<{
  value: TooltipContextType;
  children: React.ReactNode;
}> = ({ value, children }) => {
  return (
    <TooltipContext.Provider value={value}>{children}</TooltipContext.Provider>
  );
};
// The component that triggers the tooltip's visibility. It wraps the element that, when interacted with, will show or hide the tooltip content.
export const TooltipTrigger: React.FC<TooltipTriggerProps> = React.memo(
  ({ children, views, asChild = false, ...props }) => {
    const { openTooltip, closeTooltip, triggerRef, contentId, triggerId } =
      useTooltipContext();
    // Memoized callback function to open the tooltip when the trigger element's mouseEnter event occurs.
    const handleMouseEnter = useCallback(() => openTooltip(), [openTooltip]);
    // Memoized callback function to close the tooltip when the trigger element's mouseLeave event occurs.
    const handleMouseLeave = useCallback(() => closeTooltip(), [closeTooltip]);
    // Memoized callback function to open the tooltip when the trigger element receives focus.
    const handleFocus = useCallback(() => openTooltip(), [openTooltip]);
    // Memoized callback function to close the tooltip when the trigger element loses focus.
    const handleBlur = useCallback(() => closeTooltip(), [closeTooltip]);
    // Collects all necessary properties and event handlers for the tooltip trigger element, including accessibility attributes and custom views.
    const triggerProps = {
      ref: triggerRef,
      onMouseEnter: handleMouseEnter,
      onMouseLeave: handleMouseLeave,
      onFocus: handleFocus,
      onBlur: handleBlur,
      id: triggerId,
      'aria-describedby': contentId,
      ...views?.container,
      ...props,
    };
    if (asChild && React.isValidElement(children)) {
      return React.cloneElement(children, triggerProps);
    }
    return (
      <View display="inline-block" {...triggerProps}>
        {children}
      </View>
    );
  }
);
export const TooltipContent: React.FC<TooltipContentProps> = React.memo(
  ({ children, views, ...props }) => {
    const { isOpen, contentRef, contentId, triggerId } = useTooltipContext();
    const popoverMotion = useMemo(() => getPopoverMotion('top', 4), []);
    return (
      <Presence
        show={isOpen}
        enter={popoverMotion.enter}
        exit={popoverMotion.exit}
        unmountOnExit
      >
        <View
          ref={contentRef}
          id={contentId}
          role="tooltip"
          aria-labelledby={triggerId}
          data-state={isOpen ? 'open' : 'closed'}
          {...views?.container}
          {...props}
        >
          {children}
        </View>
      </Presence>
    );
  }
);
export const TooltipView: React.FC<
  {
    content: React.ReactNode;
    children: React.ReactNode;
    position?: Position;
    align?: Alignment;
    size?: string;
    variant?: string;
    showArrow?: boolean;
    views?: TooltipStyles;
  } & Omit<ViewProps, 'position' | 'content' | 'size'>
> = ({
  content,
  children,
  position = 'top',
  align = 'center',
  size = 'md',
  variant = 'default',
  showArrow = true,
  views,
  themeMode: elementMode,
  ...props
}) => {
  const { isOpen, triggerRef, contentRef, contentId, triggerId } =
    useTooltipContext();
  const { ref: positionRef, relation } = useElementPosition({
    trackChanges: true,
    trackOnHover: true,
    trackOnScroll: true,
    trackOnResize: true,
  });
  const computePosition = () => {
    if (!triggerRef?.current) return null;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const viewportW =
      typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportH =
      typeof window !== 'undefined' ? window.innerHeight : 768;
    const minSpaceV = 56;
    const minSpaceH = 140;
    let placement = position;
    if (
      position === 'top' &&
      triggerRect.top < minSpaceV &&
      viewportH - triggerRect.bottom > triggerRect.top
    ) {
      placement = 'bottom';
    } else if (
      position === 'bottom' &&
      viewportH - triggerRect.bottom < minSpaceV &&
      triggerRect.top > viewportH - triggerRect.bottom
    ) {
      placement = 'top';
    } else if (
      position === 'right' &&
      viewportW - triggerRect.right < minSpaceH &&
      triggerRect.left > viewportW - triggerRect.right
    ) {
      placement = 'left';
    } else if (
      position === 'left' &&
      triggerRect.left < minSpaceH &&
      viewportW - triggerRect.right > triggerRect.left
    ) {
      placement = 'right';
    }

    let x = 0;
    let y = 0;
    switch (placement) {
      case 'top':
        x =
          align === 'start'
            ? triggerRect.left
            : align === 'end'
            ? triggerRect.right
            : triggerRect.left + triggerRect.width / 2;
        y = triggerRect.top - 8;
        break;
      case 'bottom':
        x =
          align === 'start'
            ? triggerRect.left
            : align === 'end'
            ? triggerRect.right
            : triggerRect.left + triggerRect.width / 2;
        y = triggerRect.bottom + 8;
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
    return { x, y, placement };
  };

  const [optimalPosition, setOptimalPosition] = useState({
    x: 0,
    y: 0,
    placement: position,
  });
  const lastPositionRef = useRef(optimalPosition);
  useEffect(() => {
    if (triggerRef?.current && positionRef) {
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
  }, [isOpen, position, align, triggerRef, contentRef, relation]);

  const livePosition = isOpen ? computePosition() : null;
  if (livePosition) {
    lastPositionRef.current = livePosition;
  }
  const activePosition = livePosition ?? lastPositionRef.current;

  const placementSide = (activePosition.placement || position) as OverlaySide;
  const popoverMotion = useMemo(
    () => getPopoverMotion(placementSide, 4),
    [placementSide]
  );
  const transformOrigin = useMemo(
    () => getPopoverTransformOrigin(placementSide, align as OverlayAlign),
    [placementSide, align]
  );
  const arrowStyles = useMemo(
    () =>
      showArrow ? getArrowStyles(activePosition.placement as Position) : {},
    [showArrow, activePosition.placement]
  );
  const positionStyles = useMemo((): React.CSSProperties => {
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
  }, [
    activePosition.x,
    activePosition.y,
    activePosition.placement,
    align,
    transformOrigin,
  ]);
  return (
    <View
      position="relative"
      display="inline-block"
      {...views?.container}
      {...props}
    >
      <TooltipTrigger>{children}</TooltipTrigger>
      <Presence
        show={isOpen}
        enter={popoverMotion.enter}
        exit={popoverMotion.exit}
        unmountOnExit
      >
        <View
          ref={contentRef}
          id={contentId}
          role="tooltip"
          aria-hidden={!isOpen || undefined}
          aria-labelledby={triggerId}
          data-state={isOpen ? 'open' : 'closed'}
          data-side={placementSide}
          borderRadius={8}
          boxShadow="0px 4px 12px rgba(0, 0, 0, 0.14)"
          style={positionStyles}
          {...TooltipSizes[size as keyof typeof TooltipSizes]}
          {...TooltipVariants[variant as keyof typeof TooltipVariants]}
          {...views?.content}
        >
          {typeof content === 'string' ? (
            <Text {...views?.text}>{content}</Text>
          ) : (
            content
          )}
          {showArrow && <View {...arrowStyles} {...views?.arrow} />}
        </View>
      </Presence>
    </View>
  );
};
