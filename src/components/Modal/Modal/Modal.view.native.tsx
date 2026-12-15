/**
 * ModalView (React Native) – uses RN's built-in <Modal/> for proper portal
 * + dismissal behaviour. Drops web-only concepts: position:fixed, viewport
 * units (vw/vh), backdropFilter, cursor.
 *
 * Same public API as the web variant: ModalOverlay / ModalContainer /
 * ModalHeader / ModalBody / ModalFooter.
 */

import React, { createContext, useCallback, useContext, useMemo } from 'react';
import { Modal as RNModal } from 'react-native';
import {
  View,
  Horizontal,
  ViewProps,
  Vertical,
  Center,
  Presence,
} from 'app-studio';
import { CloseIcon } from '../../Icon/FixedIcons';
import { hideModal } from './Modal.store';
import {
  BodyProps,
  ContainerProps,
  FooterProps,
  HeaderProps,
} from '../Modal/Modal.props';
import {
  ContainerShapes,
  OverlayAlignments,
  HeaderIconSizes,
  ModalTypography,
} from '../Modal/Modal.style';
import { Position } from './Modal.type';
import {
  MotionScope,
  OVERLAY_MOTION,
  useComponentMotion,
} from 'src/design-system/motion';

const ModalMotionContext = createContext<{
  isOpen: boolean;
  disableMotion?: boolean;
} | null>(null);

export interface OverlayProps {
  views?: {
    container?: ViewProps;
    view?: ViewProps;
  };
  blur?: number;
  isOpen?: boolean;
  isClosePrevented?: boolean;
  onClose?: () => void;
  position?: Position;
  children?: React.ReactNode;
  disableMotion?: boolean;
}

export const ModalOverlay: React.FC<OverlayProps & any> = React.memo(
  ({
    children,
    isOpen = false,
    isClosePrevented = false,
    onClose = () => {},
    position = 'center',
    views,
    disableMotion,
    ...props
  }) => {
    const { reduced } = useComponentMotion(disableMotion);
    const motionCtx = useMemo(
      () => ({ isOpen, disableMotion }),
      [isOpen, disableMotion]
    );
    const handlePress = useCallback(() => {
      if (!isClosePrevented) onClose();
    }, [isClosePrevented, onClose]);

    return (
      <MotionScope disableMotion={disableMotion}>
        <ModalMotionContext.Provider value={motionCtx}>
          <RNModal
            visible={isOpen}
            transparent
            animationType={reduced ? 'none' : 'fade'}
            onRequestClose={handlePress}
          >
            <Center
              flex={1}
              backgroundColor="color-dark-50-360"
              {...OverlayAlignments[position]}
              {...views?.container}
            >
              <View
                position="absolute"
                top={0}
                bottom={0}
                left={0}
                right={0}
                onPress={isClosePrevented ? undefined : handlePress}
                accessible={false}
                importantForAccessibility="no"
              />
              <View
                accessibilityViewIsModal={isOpen}
                onAccessibilityEscape={handlePress}
                pointerEvents="box-none"
                flex={1}
                width="100%"
                justifyContent="center"
                alignItems="center"
                {...props}
                {...views?.view}
              >
                {children}
              </View>
            </Center>
          </RNModal>
        </ModalMotionContext.Provider>
      </MotionScope>
    );
  }
);

const nativeShadow = {
  elevation: 5,
  shadowColor: 'rgba(0, 0, 0, 0.15)',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 1,
  shadowRadius: 16,
};

export const ModalContainer: React.FC<ContainerProps> = React.memo(
  ({
    children,
    shadow,
    isFullScreen = false,
    shape = 'rounded',
    views,
    isOpen,
    disableMotion,
    position: _position,
    ...props
  }) => {
    const overlayMotion = useContext(ModalMotionContext);
    const effectiveOpen = isOpen ?? overlayMotion?.isOpen ?? true;
    const effectiveDisableMotion =
      disableMotion ?? overlayMotion?.disableMotion;

    // stopPropagation isn't needed on RN — touch events don't bubble up like web
    return (
      <MotionScope disableMotion={effectiveDisableMotion}>
        <Presence
          show={effectiveOpen}
          enter={OVERLAY_MOTION.modalEnter}
          exit={OVERLAY_MOTION.modalExit}
          unmountOnExit={false}
          appear
        >
          <Vertical
            backgroundColor="color-white"
            width={isFullScreen ? '100%' : '90%'}
            maxWidth={600}
            {...(shadow ? shadow : nativeShadow)}
            {...ContainerShapes[shape]}
            {...props}
            {...views?.container}
          >
            {children}
          </Vertical>
        </Presence>
      </MotionScope>
    );
  }
);

export const ModalHeader: React.FC<HeaderProps> = React.memo(
  ({
    children,
    buttonColor = 'theme-primary',
    iconSize = 'md',
    buttonSize,
    buttonPosition = 'right',
    closeButtonLabel = 'Close dialog',
    views,
    onClose: onCloseProp,
    ...props
  }) => {
    const onClose = onCloseProp ? onCloseProp : hideModal;
    const buttonIcon = (
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={closeButtonLabel}
        onPress={onClose}
      >
        <CloseIcon
          widthHeight={HeaderIconSizes[buttonSize ?? iconSize]}
          color={buttonColor}
        />
      </View>
    );
    return (
      <Horizontal
        justifyContent={buttonPosition === 'none' ? 'center' : 'space-between'}
        alignItems="center"
        paddingVertical={16}
        paddingHorizontal={24}
        borderBottomWidth={1}
        borderBottomColor="color-gray-200"
        {...props}
        {...views?.header}
      >
        {buttonPosition === 'left' && buttonIcon}
        {children}
        {buttonPosition === 'right' && buttonIcon}
      </Horizontal>
    );
  }
);

export const ModalBody: React.FC<BodyProps> = React.memo(
  ({ children, views, ...props }) => {
    return (
      <View
        paddingVertical={16}
        paddingHorizontal={24}
        fontSize={ModalTypography.body.fontSize}
        fontWeight={ModalTypography.body.fontWeight}
        color={ModalTypography.body.color}
        {...props}
        {...views?.view}
      >
        {children}
      </View>
    );
  }
);

export const ModalFooter: React.FC<FooterProps> = React.memo(
  ({ children, views, ...props }) => {
    return (
      <Horizontal
        marginTop="auto"
        alignItems="center"
        justifyContent="flex-end"
        paddingVertical={16}
        paddingHorizontal={24}
        borderTopWidth={1}
        borderTopColor="color-gray-200"
        gap={12}
        {...props}
        {...views?.container}
      >
        {children}
      </Horizontal>
    );
  }
);
