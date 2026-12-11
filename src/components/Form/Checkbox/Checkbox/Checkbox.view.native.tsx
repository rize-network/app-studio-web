/**
 * Checkbox View Component (React Native)
 *
 * RN counterpart of Checkbox.view.tsx. React Native has no native checkbox,
 * so we simulate one with a pressable <View/> that displays a TickIcon when
 * checked (or MinusIcon when indeterminate). Drops web-only concepts: cursor,
 * transitions, _hover (we use isHovered state only via onPress feedback).
 */

import React from 'react';
import { Typography, Center, Text, Horizontal, Vertical } from 'app-studio';
import { TickIcon, MinusIcon } from '../../../Icon/FixedIcons';

import { CheckboxViewProps } from './Checkbox.props';
import { IconSizes, Sizes, VariantStyles, StateStyles } from './Checkbox.style';
import { getCheckboxSelection } from './Checkbox.state';
import { mergeDesignSystemViews } from 'src/design-system/theme';
import { useComponentMotion } from 'src/design-system/motion';

const CheckboxView: React.FC<CheckboxViewProps> = ({
  id,
  icon,
  name,
  label,
  isChecked,
  onChange,
  onValueChange,
  shadow = {},
  labelPosition = 'right',
  size = 'md',
  error = false,
  isSelected = false,
  isHovered = false,
  isDisabled = false,
  isReadOnly = false,
  isIndeterminate = false,
  defaultIsSelected = false,
  setIsSelected = () => {},
  setIsHovered = () => {},
  views: instanceViews = {},
  themeViews,
  infoText,
  helperText,
  disableMotion = false,
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const { checked, toggle } = getCheckboxSelection({
    isChecked,
    isSelected,
    isReadOnly,
    isDisabled,
    onChange,
    onValueChange,
    setIsSelected,
  });

  const variant = isIndeterminate
    ? 'indeterminate'
    : checked
    ? 'selected'
    : 'unselected';

  const stateStyle = error
    ? StateStyles.error[variant]
    : isDisabled
    ? StateStyles.disabled[variant]
    : {};
  const views = themeViews
    ? mergeDesignSystemViews<NonNullable<CheckboxViewProps['views']>>(
        themeViews,
        { checkbox: { ...VariantStyles[variant], ...stateStyle } },
        instanceViews
      )
    : instanceViews;

  const containerStyle = {
    gap: 8,
    color: error ? 'theme-error' : isDisabled ? 'color-gray-400' : 'inherit',
    opacity: isDisabled ? 0.6 : 1,
    ...views['label'],
  };

  const checkboxStyle = {
    ...VariantStyles[variant],
    ...stateStyle,
    borderRadius: 6,
    ...Sizes[size],
    ...shadow,
    ...views['checkbox'],
  };

  const canInteract = !isDisabled && !isReadOnly;

  return (
    <Vertical {...containerStyle}>
      <Horizontal
        gap={12}
        fontSize={Typography.fontSizes[size]}
        alignItems="center"
        interactive={canInteract && !reduced ? 'press' : undefined}
        {...props}
        nativeID={id ?? props.nativeID}
        onPress={canInteract ? toggle : undefined}
        accessible
        accessibilityRole="checkbox"
        accessibilityLabel={
          props.accessibilityLabel ?? props['aria-label'] ?? label
        }
        accessibilityState={{
          ...props.accessibilityState,
          checked: isIndeterminate ? 'mixed' : checked,
          disabled: isDisabled || isReadOnly,
        }}
      >
        {labelPosition === 'left' && label && (
          <Text size={size} fontWeight="500" {...views?.label}>
            {label}
          </Text>
        )}
        <Center {...checkboxStyle}>
          {isIndeterminate ? (
            <Center
              enter={
                reduced
                  ? undefined
                  : {
                      from: { opacity: 0, scale: 0.72 },
                      duration: 'fast',
                      ease: 'spring',
                    }
              }
            >
              <MinusIcon widthHeight={IconSizes[size]} color="color-white" />
            </Center>
          ) : (
            checked && (
              <Center
                enter={
                  reduced
                    ? undefined
                    : {
                        from: { opacity: 0, scale: 0.72 },
                        duration: 'fast',
                        ease: 'spring',
                      }
                }
              >
                {icon ?? (
                  <TickIcon widthHeight={IconSizes[size]} color="color-white" />
                )}
              </Center>
            )
          )}
        </Center>
        {labelPosition === 'right' && label && (
          <Text size={size} fontWeight="500" {...views?.label}>
            {label}
          </Text>
        )}
      </Horizontal>
      {infoText && (
        <Text
          marginLeft={labelPosition === 'left' ? 0 : 36}
          color="color-gray-500"
          size="sm"
          fontWeight="400"
          lineHeight={20}
          {...views?.infoText}
        >
          {infoText}
        </Text>
      )}
      {error && (
        <Text
          size="xs"
          marginTop={4}
          marginHorizontal={0}
          color="theme-error"
          fontWeight="500"
        >
          {error}
        </Text>
      )}
    </Vertical>
  );
};

export default CheckboxView;
