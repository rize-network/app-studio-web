/**
 * Radio View Component (React Native)
 *
 * RN counterpart of Radio.view.tsx. No native radio in RN — we simulate it
 * with a pressable circle <View/> containing an inner filled dot when
 * selected. Drops web-only concepts: cursor, transitions, _hover.
 */

import React from 'react';
import {
  Center,
  Horizontal,
  Presence,
  Text,
  Typography,
  Vertical,
  View,
} from 'app-studio';
import { RadioViewProps } from './Radio.props';
import {
  Sizes,
  DotSizes,
  VariantStyles,
  StateStyles,
  DotStyles,
  DotStateStyles,
} from './Radio.style';
import {
  MotionScope,
  useComponentMotion,
} from '../../../../design-system/motion';

const RADIO_DOT_ENTER = {
  from: { opacity: 0, scale: 0.2 },
  duration: 'fast' as const,
  ease: 'spring' as const,
};

const RADIO_DOT_EXIT = {
  from: { opacity: 0, scale: 0.2 },
  duration: 'fast' as const,
  ease: 'out' as const,
};

const RadioView: React.FC<RadioViewProps> = ({
  id,
  icon,
  name,
  label,
  value,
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
  defaultIsSelected = false,
  setIsSelected = () => {},
  setIsHovered = () => {},
  views = { radio: {}, label: {} },
  infoText,
  helperText,
  disableMotion = false,
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const canInteract = !isReadOnly && !isDisabled;
  const handleChange = () => {
    if (canInteract) {
      if (setIsSelected) setIsSelected(true);
      // `value` is optional on RadioProps; a radio without one reports ''
      // rather than handing callers an `undefined` they have to narrow.
      if (onChange) onChange(value ?? '');
      if (onValueChange) onValueChange(value ?? '');
    }
  };

  const checked = Boolean(isChecked || isSelected);
  const variant = checked ? 'selected' : 'unselected';

  const stateStyle = error
    ? StateStyles.error[variant]
    : isDisabled
    ? StateStyles.disabled[variant]
    : {};

  const dotStateStyle = error
    ? DotStateStyles.error[variant]
    : isDisabled
    ? DotStateStyles.disabled[variant]
    : {};

  const containerStyle = {
    gap: 8,
    color: error ? 'theme-error' : isDisabled ? 'color-gray-400' : 'inherit',
    opacity: isDisabled ? 0.6 : 1,
    ...views['label'],
  };

  const radioStyle = {
    ...VariantStyles[variant],
    ...stateStyle,
    borderRadius: 9999,
    backgroundColor: 'color-white',
    ...Sizes[size],
    ...shadow,
    ...views['radio'],
  };

  const dotStyle = {
    ...DotStyles[variant],
    ...dotStateStyle,
    borderRadius: 9999,
    ...DotSizes[size],
  };

  return (
    <MotionScope disableMotion={disableMotion}>
      <View
        onPress={canInteract ? handleChange : undefined}
        interactive={canInteract && !reduced ? 'press' : undefined}
        fontSize={Typography.fontSizes[size]}
        {...containerStyle}
        {...props}
      >
        <Vertical gap={8}>
          <Horizontal gap={12} alignItems="center">
            {labelPosition === 'left' && label && (
              <Text size={size} fontWeight="500" {...views?.label}>
                {label}
              </Text>
            )}
            <Center {...radioStyle}>
              <Presence
                show={checked}
                enter={RADIO_DOT_ENTER}
                exit={RADIO_DOT_EXIT}
                unmountOnExit
              >
                <View {...dotStyle} />
              </Presence>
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
        </Vertical>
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
      </View>
    </MotionScope>
  );
};

export default RadioView;
