/**
 * Checkbox View Component
 *
 * Renders a checkbox with various styles and states
 * according to the design guidelines.
 */

import React from 'react';
import {
  Center,
  Draw,
  Horizontal,
  Input,
  Text,
  Typography,
  Vertical,
  View,
} from 'app-studio';
import { Label } from '../../../Form/Label/Label';
import { CheckboxViewProps } from './Checkbox.props';
import { IconSizes, Sizes, VariantStyles, StateStyles } from './Checkbox.style';
import { getCheckboxSelection } from './Checkbox.state';
import { mergeDesignSystemViews } from 'src/design-system/theme';
import {
  MotionScope,
  OVERLAY_MOTION,
  useComponentMotion,
} from 'src/design-system/motion';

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
  const generatedId = React.useId();
  const checkboxId = id ?? generatedId;
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = React.useState(false);
  const { reduced, transition } = useComponentMotion(disableMotion);
  const { checked, toggle } = getCheckboxSelection({
    isChecked,
    isSelected,
    isReadOnly,
    isDisabled,
    onChange,
    onValueChange,
    setIsSelected,
  });

  // `indeterminate` only exists as a DOM property, never as an attribute.
  React.useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = isIndeterminate;
  }, [isIndeterminate]);

  const handleHover = () => setIsHovered(!isHovered);
  const canInteract = !isDisabled && !isReadOnly;
  const isActive = isIndeterminate || checked;
  const dataState = isIndeterminate
    ? 'indeterminate'
    : checked
    ? 'checked'
    : 'unchecked';

  /**
   * Determine the variant based on component state
   */
  const variant = isIndeterminate
    ? 'indeterminate'
    : checked
    ? 'selected'
    : 'unselected';

  /**
   * Apply state-specific styles
   */
  const stateStyle = error
    ? StateStyles.error[variant]
    : isDisabled
    ? StateStyles.disabled[variant]
    : isHovered
    ? StateStyles.hover[variant]
    : {};
  const views = themeViews
    ? mergeDesignSystemViews<NonNullable<CheckboxViewProps['views']>>(
        themeViews,
        { checkbox: { ...VariantStyles[variant], ...stateStyle } },
        instanceViews
      )
    : instanceViews;

  /**
   * Styles for the checkbox component
   */
  const checkboxStyle = {
    container: {
      // Layout properties
      gap: 8, // 2 × 4px grid
      display: 'flex' as const,
      height: 'fit-content',
      flexDirection: 'column' as const,
      width: 'fit-content',

      // Visual properties — inherit so the brand/page ink shows on every surface
      color: error ? 'theme-error' : isDisabled ? 'color-gray-400' : 'inherit',

      // State properties
      cursor: isDisabled ? 'not-allowed' : isReadOnly ? 'default' : 'pointer',
      opacity: isDisabled ? 0.6 : 1,

      // Animation
      transition: transition('fast'),

      // Apply custom styles
      ...views['label'],
    },
    checkbox: {
      // Base variant styles
      ...VariantStyles[variant],

      // State-specific styles
      ...stateStyle,

      // Visual properties
      borderRadius: 6, // radius-sm

      // Size properties
      ...Sizes[size],

      // Animation
      transition: transition('fast'),

      // Apply shadow and custom styles; apply design-system `_checked` overrides
      // onto the visible box when selected/indeterminate so default unchecked
      // `backgroundColor: 'color-white'` never hides the white checkmark.
      ...shadow,
      ...views['checkbox'],
      ...(isActive && !error && !isDisabled
        ? ((views['checkbox'] as Record<string, any> | undefined)?._checked ??
            VariantStyles[variant])
        : {}),
    },
  };

  const infoTextId = `${checkboxId}-info`;
  const errorId = `${checkboxId}-error`;
  const describedBy =
    [infoText ? infoTextId : '', error ? errorId : '']
      .filter(Boolean)
      .join(' ') || undefined;
  const glyphSize = IconSizes[size];

  return (
    <MotionScope disableMotion={disableMotion}>
      <Vertical {...checkboxStyle.container}>
        <Label
          htmlFor={checkboxId}
          onMouseEnter={handleHover}
          onMouseLeave={handleHover}
          size={Typography.fontSizes[size]}
          cursor="inherit"
        >
          <Horizontal gap={12} alignItems="center">
            {/* Label on the left side */}
            {labelPosition === 'left' && label && (
              <Text
                size={size}
                fontWeight="500" // Medium weight for better readability
                {...views?.label}
              >
                {label}
              </Text>
            )}
            {/* Checkbox */}
            <Center
              position="relative"
              data-checkbox-box=""
              data-state={dataState}
              interactive={canInteract && !reduced ? 'press' : undefined}
              {...checkboxStyle.checkbox}
              {...(isFocused ? StateStyles.focus : {})}
            >
              {/* Real control: a transparent input covering the visible box, so
                  the element found by role/name is the one that receives clicks */}
              <Input
                ref={inputRef}
                type="checkbox"
                id={checkboxId}
                name={name}
                checked={checked}
                aria-checked={isIndeterminate ? 'mixed' : undefined}
                onChange={toggle}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                disabled={isDisabled}
                readOnly={isReadOnly}
                position="absolute"
                top={0}
                left={0}
                width="100%"
                height="100%"
                margin={0}
                opacity={0}
                zIndex={1}
                cursor={
                  isDisabled
                    ? 'not-allowed'
                    : isReadOnly
                    ? 'default'
                    : 'pointer'
                }
                aria-describedby={describedBy}
                // Consumer rest props (aria-*, role, data-*) belong on the real
                // control, not the wrapping label.
                {...props}
              />
              {isIndeterminate ? (
                <View
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  color="color-white"
                  enter={
                    reduced
                      ? undefined
                      : {
                          from: { opacity: 0, scale: 0.8 },
                          duration: 'fast',
                          ease: 'spring',
                        }
                  }
                  pointerEvents="none"
                >
                  <svg
                    width={glyphSize}
                    height={glyphSize}
                    viewBox="0 0 16 16"
                    fill="none"
                    aria-hidden="true"
                  >
                    <Draw
                      when={isIndeterminate}
                      duration="fast"
                      ease="out"
                      disableTransition={reduced}
                    >
                      <path
                        d="M3.5 8H12.5"
                        stroke="currentColor"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                      />
                    </Draw>
                  </svg>
                </View>
              ) : (
                checked &&
                (icon ? (
                  <View
                    display="inline-flex"
                    alignItems="center"
                    justifyContent="center"
                    color="color-white"
                    enter={
                      reduced
                        ? undefined
                        : {
                            from: { opacity: 0, scale: 0.72 },
                            duration: 'fast',
                            ease: 'spring',
                          }
                    }
                    pointerEvents="none"
                  >
                    {icon}
                  </View>
                ) : (
                  <View
                    display="inline-flex"
                    alignItems="center"
                    justifyContent="center"
                    color="color-white"
                    enter={
                      reduced
                        ? undefined
                        : {
                            from: { opacity: 0, scale: 0.72 },
                            duration: 'fast',
                            ease: 'spring',
                          }
                    }
                    pointerEvents="none"
                  >
                    <svg
                      width={glyphSize}
                      height={glyphSize}
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                      data-checkbox-check=""
                    >
                      <Draw
                        when={isActive}
                        duration="fast"
                        ease="out"
                        disableTransition={reduced}
                      >
                        <path
                          d="M3.25 8.25L6.5 11.5L12.75 4.75"
                          stroke="currentColor"
                          strokeWidth={2.2}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </Draw>
                    </svg>
                  </View>
                ))
              )}
            </Center>
            {/* Label on the right side */}
            {labelPosition === 'right' && label && (
              <Text
                size={size}
                fontWeight="500" // Medium weight for better readability
                {...views?.label}
              >
                {label}
              </Text>
            )}
          </Horizontal>
        </Label>
        {/* Info text — outside the <label> so it describes the input through
            `aria-describedby` instead of polluting its accessible name */}
        {infoText && (
          <Text
            id={infoTextId}
            marginLeft={labelPosition === 'left' ? 0 : 36} // 9 × 4px grid
            color="color-gray-500"
            size="sm"
            fontWeight="400" // Regular weight
            lineHeight="20px"
            {...views?.infoText}
          >
            {infoText}
          </Text>
        )}

        {/* Error message — outside the <label> for the same reason */}
        {error && (
          <Text
            id={errorId}
            size="xs"
            marginTop={4} // 1 × 4px grid
            marginHorizontal={0}
            color="theme-error"
            fontWeight="500" // Medium weight for better readability
            enter={reduced ? undefined : OVERLAY_MOTION.feedbackEnter}
            transition={transition('fast')}
          >
            {error}
          </Text>
        )}
      </Vertical>
    </MotionScope>
  );
};

export default CheckboxView;
