import React from 'react';

import { PasswordProps } from './Password/Password.props';
import { usePasswordState } from './Password/Password.state';
import {
  PASSWORD_TOGGLE_INPUT_PADDING_RIGHT,
  PasswordToggle,
} from './Password/PasswordToggle';
import TextFieldView from '../TextField/TextField/TextField.view';
import { useFieldDesignSystemProps } from '../../Input/useFieldDesignSystemProps';

/**
 * Icon glyph sizing inside the accessible 44x44 toggle button scales with the
 * field size while preserving a full minimum touch target.
 */
const TOGGLE_ICON_SIZE: Record<string, number> = {
  xs: 14,
  sm: 16,
  md: 16,
  lg: 18,
  xl: 20,
};

const PasswordComponent: React.FC<PasswordProps> = ({
  visibleIcon,
  hiddenIcon,
  showPasswordLabel = 'Show password',
  hidePasswordLabel = 'Hide password',
  ...props
}) => {
  const { props: mergedProps, themeContainer } = useFieldDesignSystemProps(
    'input',
    props
  );
  const { isVisible, setIsVisible, ...passwordProps } =
    usePasswordState(mergedProps);

  const iconSize = TOGGLE_ICON_SIZE[mergedProps.size ?? 'md'] ?? 16;
  const views = {
    ...mergedProps.views,
    field: {
      ...(PASSWORD_TOGGLE_INPUT_PADDING_RIGHT > 0
        ? { paddingRight: PASSWORD_TOGGLE_INPUT_PADDING_RIGHT }
        : {}),
      ...mergedProps.views?.field,
    },
  };

  return (
    <TextFieldView
      {...passwordProps}
      {...mergedProps}
      views={views}
      themeContainer={themeContainer}
      type={isVisible ? 'text' : 'password'}
      isClearable={false}
      right={
        <PasswordToggle
          isVisible={isVisible}
          isDisabled={mergedProps.isDisabled}
          iconSize={iconSize}
          visibleIcon={visibleIcon}
          hiddenIcon={hiddenIcon}
          showPasswordLabel={showPasswordLabel}
          hidePasswordLabel={hidePasswordLabel}
          onToggle={() => setIsVisible(!isVisible)}
        />
      }
    />
  );
};

/**
 * To allow users to securely enter sensitive information
 */
export const Password = PasswordComponent;
