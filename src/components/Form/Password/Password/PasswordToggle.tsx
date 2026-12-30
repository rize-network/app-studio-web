import React from 'react';
import { Element, View } from 'app-studio';
import { CloseEyeIcon, OpenEyeIcon } from '../../../Icon/Icon';

import type { PasswordToggleProps } from './PasswordToggle.props';

export const PASSWORD_TOGGLE_INPUT_PADDING_RIGHT = 44;

export const PasswordToggle: React.FC<PasswordToggleProps> = ({
  isVisible,
  isDisabled = false,
  iconSize,
  visibleIcon,
  hiddenIcon,
  showPasswordLabel,
  hidePasswordLabel,
  onToggle,
}) => {
  const icon = isVisible
    ? visibleIcon ?? <OpenEyeIcon widthHeight={iconSize} aria-hidden="true" />
    : hiddenIcon ?? <CloseEyeIcon widthHeight={iconSize} aria-hidden="true" />;

  return (
    <Element
      as="button"
      type="button"
      aria-label={isVisible ? hidePasswordLabel : showPasswordLabel}
      aria-pressed={isVisible}
      disabled={isDisabled || undefined}
      minWidth={44}
      minHeight={44}
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      position="absolute"
      right={0}
      top="50%"
      backgroundColor="transparent"
      border="none"
      padding={0}
      margin={0}
      borderRadius={6}
      color="color-gray-500"
      cursor={isDisabled ? 'not-allowed' : 'pointer'}
      transition="color 0.2s ease"
      _hover={isDisabled ? undefined : { color: 'theme-text' }}
      _focusVisible={{
        outline: '2px solid theme-primary',
        outlineOffset: -2,
      }}
      style={{ transform: 'translateY(-50%)' }}
      onClick={(event: React.MouseEvent<HTMLButtonElement>) => {
        event.stopPropagation();
        if (!isDisabled) {
          onToggle();
        }
      }}
    >
      <View
        aria-hidden="true"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        pointerEvents="none"
      >
        {icon}
      </View>
    </Element>
  );
};
