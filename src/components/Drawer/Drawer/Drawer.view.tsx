import React, { createContext, useContext, useMemo, useRef } from 'react';
import { Element, View, Horizontal, Vertical, Presence } from 'app-studio';
import { CloseIcon } from '../../Icon/Icon';
import {
  DrawerOverlayProps,
  DrawerContainerProps,
  DrawerHeaderProps,
  DrawerBodyProps,
  DrawerFooterProps,
} from './Drawer.props';
import { DrawerPlacements, DrawerSizes } from './Drawer.style';
import {
  getDrawerMotion,
  MotionScope,
  OVERLAY_MOTION,
  useComponentMotion,
} from 'src/design-system/motion';
import {
  DialogFocus,
  DialogTitleContext,
  keepTabInside,
  useDialogName,
  useDialogTitleId,
} from 'src/design-system/dialogFocus';

interface DrawerMotionContextValue {
  isOpen: boolean;
  disableMotion?: boolean;
}

const DrawerMotionContext = createContext<DrawerMotionContextValue | null>(
  null
);

// Renders a semi-transparent overlay that covers the screen when the drawer is open, handling background interaction and closing behavior.
export const DrawerOverlay: React.FC<DrawerOverlayProps> = ({
  // Indicates whether the drawer overlay is currently visible.
  isOpen,
  // Callback function executed when the overlay or the Escape key is used to close the drawer.
  onClose,
  // Boolean flag to prevent the drawer from closing when the overlay is clicked or the Escape key is pressed.
  isClosePrevented,
  // Applies a CSS blur effect to the background content behind the overlay.
  blur,
  // Optional opt-out for motion transitions.
  disableMotion,
  // The content to be rendered within the DrawerOverlay, typically the DrawerContainer itself.
  children,
  ...props
}) => {
  const motionCtx = useMemo(
    () => ({ isOpen, disableMotion }),
    [isOpen, disableMotion]
  );

  const { title, nameProps } = useDialogName('Drawer');
  const dialog = useRef<HTMLDivElement>(null);

  // Handles clicks on the overlay to close the drawer, unless closing is explicitly prevented.
  const handleClick = () => {
    if (!isClosePrevented) onClose();
  };
  // A React hook to add and remove an event listener for keyboard input, specifically handling the 'Escape' key to close the drawer.
  React.useEffect(() => {
    // Callback function that checks if the 'Escape' key was pressed while the drawer is open and closes it if not prevented.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen && !isClosePrevented) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isClosePrevented, onClose]);

  return (
    <MotionScope disableMotion={disableMotion}>
      <DrawerMotionContext.Provider value={motionCtx}>
        <Presence
          show={isOpen}
          enter={OVERLAY_MOTION.backdropEnter}
          exit={OVERLAY_MOTION.panelBackdropExit}
          unmountOnExit
        >
          <View
            data-testid="drawer-overlay"
            data-state={isOpen ? 'open' : 'closed'}
            ref={dialog}
            role="dialog"
            aria-modal={isOpen || undefined}
            aria-hidden={!isOpen || undefined}
            {...(props['aria-label'] ? {} : nameProps)}
            tabIndex={-1}
            outline="none"
            onKeyDown={keepTabInside}
            position="fixed"
            top={0}
            left={0}
            right={0}
            bottom={0}
            zIndex={1000}
            onClick={handleClick}
            backgroundColor="color-dark-50-360"
            backdropFilter={blur ? `blur(${blur}px)` : undefined}
            pointerEvents={isOpen ? 'auto' : 'none'}
            {...props}
          >
            <DialogFocus dialog={dialog} isOpen={isOpen} />
            <DialogTitleContext.Provider value={title}>
              {children}
            </DialogTitleContext.Provider>
          </View>
        </Presence>
      </DrawerMotionContext.Provider>
    </MotionScope>
  );
};
export const DrawerContainer: React.FC<DrawerContainerProps> = ({
  placement = 'right',
  size = 'md',
  isOpen,
  disableMotion,
  children,
  ...props
}) => {
  const overlayMotion = useContext(DrawerMotionContext);
  const effectiveOpen = isOpen ?? overlayMotion?.isOpen ?? false;
  const effectiveDisableMotion = disableMotion ?? overlayMotion?.disableMotion;
  const drawerMotion = useMemo(() => getDrawerMotion(placement), [placement]);

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };
  const isVertical = placement === 'top' || placement === 'bottom';
  const dimensionProps = isVertical
    ? {
        height: size === 'full' ? '100vh' : DrawerSizes[size] || size,
        maxHeight: '100vh',
      }
    : {
        width: size === 'full' ? '100vw' : DrawerSizes[size] || size,
        maxWidth: '100vw',
      };
  const borderRadius =
    placement === 'left'
      ? '0 12px 12px 0'
      : placement === 'right'
      ? '12px 0 0 12px'
      : placement === 'top'
      ? '0 0 12px 12px'
      : '12px 12px 0 0';

  return (
    <MotionScope disableMotion={effectiveDisableMotion}>
      <Presence
        show={effectiveOpen}
        enter={drawerMotion.enter}
        exit={drawerMotion.exit}
        unmountOnExit={false}
        appear
      >
        <Vertical
          position="absolute"
          backgroundColor="color-white"
          borderRadius={borderRadius}
          data-state={effectiveOpen ? 'open' : 'closed'}
          data-placement={placement}
          {...DrawerPlacements[placement]}
          {...dimensionProps}
          onClick={handleClick}
          boxShadow="0 12px 32px rgba(15, 23, 42, 0.12)"
          {...props}
        >
          {children}
        </Vertical>
      </Presence>
    </MotionScope>
  );
};
export const DrawerHeader: React.FC<DrawerHeaderProps> = ({
  children,
  onClose,
  buttonPosition = 'right',
  ...props
}) => {
  const { reduced } = useComponentMotion();
  const titleId = useDialogTitleId();
  const closeButton = onClose && (
    <Element
      as="button"
      fontFamily="inherit"
      type="button"
      aria-label="Close drawer"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      backgroundColor="transparent"
      border={0}
      borderRadius={6}
      onClick={onClose}
      padding={8}
      interactive={reduced ? undefined : 'subtle'}
    >
      <CloseIcon widthHeight={20} color="color-gray-500" />
    </Element>
  );
  return (
    <Horizontal
      paddingHorizontal={24}
      paddingVertical={16}
      borderBottomWidth="1px"
      borderBottomColor="color-gray-200"
      alignItems="center"
      justifyContent={buttonPosition === 'none' ? 'center' : 'space-between'}
      {...props}
    >
      {buttonPosition === 'left' && closeButton}
      {titleId ? (
        <View id={titleId} display="contents">
          {children}
        </View>
      ) : (
        children
      )}
      {buttonPosition === 'right' && closeButton}
    </Horizontal>
  );
};
export const DrawerBody: React.FC<DrawerBodyProps> = ({
  children,
  ...props
}) => {
  return (
    <Vertical padding={24} flex={1} overflowY="auto" {...props}>
      {children}
    </Vertical>
  );
};
export const DrawerFooter: React.FC<DrawerFooterProps> = ({
  children,
  ...props
}) => {
  return (
    <Horizontal
      paddingHorizontal={24}
      paddingVertical={16}
      borderTopWidth="1px"
      borderTopColor="color-gray-200"
      alignItems="center"
      justifyContent="flex-end"
      gap={12}
      {...props}
    >
      {children}
    </Horizontal>
  );
};
