import React from 'react';
import { Pressable } from 'react-native';
import { CloseEyeIcon, OpenEyeIcon } from '../../../Icon/Icon';
import type { PasswordToggleProps } from './PasswordToggle.props';

export const PASSWORD_TOGGLE_INPUT_PADDING_RIGHT = 0;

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
    ? visibleIcon ?? <OpenEyeIcon widthHeight={iconSize} />
    : hiddenIcon ?? <CloseEyeIcon widthHeight={iconSize} />;

  return (
    <Pressable
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={isVisible ? hidePasswordLabel : showPasswordLabel}
      accessibilityState={{ selected: isVisible, disabled: !!isDisabled }}
      hitSlop={8}
      onPress={() => {
        if (!isDisabled) {
          onToggle();
        }
      }}
      style={{
        minWidth: 44,
        minHeight: 44,
        marginVertical: -8,
        marginRight: -8,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon}
    </Pressable>
  );
};
