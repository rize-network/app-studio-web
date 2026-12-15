/**
 * Switch View Component
 *
 * Renders a switch toggle with various styles and states
 * according to the design guidelines.
 */

import React from 'react';
import { Input, View, Text, Vertical } from 'app-studio';
import { Label } from '../../../Form/Label/Label';
import { SwitchViewProps } from './Switch.props';
import {
  KnobSizes,
  SliderPadding,
  SliderSizes,
  ContentSliderSizes,
  ContentFontSizes,
  ColorSchemes,
  TransitionStyles,
} from './Switch.style';
import { useComponentMotion } from '../../../../design-system/motion';

const SwitchContent = (props: any) => <Input type="checkbox" {...props} />;

const parsePx = (value: unknown, fallback: number): number => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = parseFloat(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const SwitchView: React.FC<SwitchViewProps> = ({
  id,
  name,
  label,
  inActiveChild,
  isChecked,
  activeChild,
  labelPosition = 'right',
  shadow = {},
  size = 'sm',
  value = false,
  isHovered = false,
  isDisabled = false,
  isReadOnly = false,
  on,
  setOn = () => {},
  onChange,
  setValue = () => {},
  setIsHovered = () => {},
  helperText,
  description,
  disableMotion = false,
  views = { slider: {}, circle: {}, label: {} },
  explicitViews,
  ...props
}) => {
  const generatedId = React.useId();
  const switchId = id ?? generatedId;
  const [isFocused, setIsFocused] = React.useState(false);
  const [isPressed, setIsPressed] = React.useState(false);
  const { reduced, transition } = useComponentMotion(disableMotion);
  const checked = typeof isChecked === 'boolean' ? isChecked : value;
  const hasContent = Boolean(activeChild || inActiveChild);
  const sliderDimensions = hasContent
    ? ContentSliderSizes[size]
    : SliderSizes[size];
  const padX = SliderPadding[size].paddingHorizontal;
  const knobOffset = `${padX}px`;
  const trackWidthPx = parsePx(
    views.slider?.width ?? sliderDimensions.width,
    48
  );
  const knobWidthPx = parsePx(views.circle?.width ?? KnobSizes[size].width, 14);
  const knobTravelPx = Math.max(0, trackWidthPx - knobWidthPx - padX * 2);
  const contentSpace = `${padX + 2}px`;
  const contentInset = `calc(${KnobSizes[size].width} + ${padX}px + 4px)`;
  const contentFontSize = ContentFontSizes[size];
  const canInteract = !isDisabled && !isReadOnly;

  const handleToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (canInteract) {
      const newValue = event.target.checked;
      setValue(newValue);
      setOn(newValue);
      if (onChange) onChange(newValue);
    }
  };
  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setIsPressed(false);
  };
  const handlePointerDown = () => {
    if (canInteract && !reduced) setIsPressed(true);
  };
  const handlePointerUp = () => setIsPressed(false);
  const handleFocus = (event: React.FocusEvent<HTMLInputElement>) => {
    let visible = true;
    try {
      visible = event.target.matches(':focus-visible');
    } catch {
      // engines without :focus-visible support: always show the ring
    }
    setIsFocused(visible);
  };
  const handleBlur = () => setIsFocused(false);
  const descriptionId = `${switchId}-description`;

  const callerSliderViews = explicitViews ? explicitViews.slider : views.slider;
  const resolvedSliderViews =
    checked && !isDisabled && !callerSliderViews?.backgroundColor
      ? {
          ...views.slider,
          backgroundColor: isHovered
            ? ColorSchemes.states.hover.active
            : ColorSchemes.default.active,
        }
      : views.slider;

  const knobScaleX = isPressed && !reduced ? 1.08 : 1;
  const knobScale = isHovered && canInteract && !reduced ? 1.02 : 1;
  const knobTransform = `translate3d(${
    checked ? knobTravelPx : 0
  }px, -50%, 0) scaleX(${knobScaleX}) scale(${knobScale})`;

  /**
   * Styles for the switch component
   */
  const switchStyle = {
    container: {
      // Layout properties
      gap: 12, // 3 × 4px grid
      display: 'flex',
      height: 'fit-content',
      width: 'fit-content',
      alignItems: 'center',

      // State properties
      cursor: isDisabled ? 'not-allowed' : isReadOnly ? 'default' : 'pointer',
      opacity: isDisabled ? 0.6 : 1,

      // Animation
      transition: transition('fast'),

      // Apply custom styles
      ...views.label,
    },
  };
  // Rest props are routed to the input only: spreading them here as well
  // landed consumer `aria-*`/`id` attributes on two elements at once.
  const control = (
    <Label
      htmlFor={switchId}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      {...switchStyle.container}
    >
      {/* Label on the left side */}
      {labelPosition === 'left' && label && (
        <Text
          fontWeight="500" // Medium weight for better readability
          color={isDisabled ? 'color-gray-400' : 'inherit'}
          transition={transition('fast')}
        >
          {label}
        </Text>
      )}

      {/* Switch slider */}
      <View
        // Layout properties
        display="flex"
        alignItems="center"
        justifyContent="center"
        position="relative"
        marginBottom={4} // 1 × 4px grid
        data-state={checked ? 'checked' : 'unchecked'}
        // Visual properties
        borderRadius="9999px" // Full rounded for pill shape
        backgroundColor={
          isDisabled
            ? ColorSchemes.default.disabled
            : checked
            ? isHovered
              ? ColorSchemes.states.hover.active
              : ColorSchemes.default.active
            : isHovered
            ? ColorSchemes.states.hover.inactive
            : ColorSchemes.default.inactive
        }
        opacity={
          !isDisabled && checked && isHovered
            ? ColorSchemes.states.hover.activeOpacity
            : 1
        }
        // State properties
        cursor={isDisabled ? 'not-allowed' : isReadOnly ? 'default' : 'pointer'}
        // Animation
        transition={reduced ? false : TransitionStyles.slider.transition}
        // Apply styles
        {...shadow}
        {...SliderPadding[size]}
        {...sliderDimensions}
        {...resolvedSliderViews}
        {...(isFocused ? ColorSchemes.states.focus : {})}
      >
        {/* Real control: a transparent input covering the whole track, so the
            element found by role/name is the one that receives clicks */}
        <SwitchContent
          id={switchId}
          name={name}
          role="switch"
          aria-checked={checked}
          position="absolute"
          top={0}
          left={0}
          width="100%"
          height="100%"
          margin={0}
          opacity={0}
          zIndex={2}
          cursor={
            isDisabled ? 'not-allowed' : isReadOnly ? 'default' : 'pointer'
          }
          checked={checked}
          onChange={handleToggle}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={isDisabled}
          readOnly={isReadOnly}
          aria-describedby={description ? descriptionId : undefined}
          {...props}
        />
        {/* Active content */}
        {activeChild && checked && (
          <View
            marginLeft={contentSpace}
            marginRight={contentInset}
            transition={transition('fast')}
            display="flex"
            alignItems="center"
            justifyContent="center"
            height="100%"
            width="100%"
            overflow="hidden"
            fontSize={contentFontSize}
            color="color-white"
            fontWeight={600}
          >
            {activeChild}
          </View>
        )}

        {/* Knob — GPU translate3d glide with subtle spring overshoot + tap stretch */}
        <View
          data-switch-thumb=""
          data-state={checked ? 'checked' : 'unchecked'}
          position="absolute"
          top="50%"
          left={knobOffset}
          borderRadius="50%"
          backgroundColor={ColorSchemes.default.knob}
          boxShadow="0 1px 3px rgba(15, 23, 42, 0.2)"
          transition={reduced ? false : TransitionStyles.knob.transition}
          style={{
            transform: knobTransform,
            transformOrigin: checked ? 'right center' : 'left center',
          }}
          zIndex={1} // Ensure knob is above content
          {...KnobSizes[size]}
          {...views['circle']}
        />

        {/* Inactive content */}
        {inActiveChild && !checked && (
          <View
            marginLeft={contentInset}
            marginRight={contentSpace}
            transition={transition('fast')}
            display="flex"
            alignItems="center"
            justifyContent="center"
            height="100%"
            width="100%"
            overflow="hidden"
            fontSize={contentFontSize}
            color="color-white"
            fontWeight={600}
          >
            {inActiveChild}
          </View>
        )}
      </View>

      {/* Label on the right side */}
      {labelPosition === 'right' && label && (
        <Text
          fontWeight="500" // Medium weight for better readability
          color={isDisabled ? 'color-gray-400' : 'inherit'}
          transition={transition('fast')}
        >
          {label}
        </Text>
      )}
    </Label>
  );

  if (!description) return control;

  // The description sits outside the <label> so it describes the input via
  // `aria-describedby` instead of polluting its accessible name.
  return (
    <Vertical gap={4} width="fit-content">
      {control}
      <Text
        id={descriptionId}
        color="color-gray-500"
        fontSize="14px"
        lineHeight="20px"
      >
        {description}
      </Text>
    </Vertical>
  );
};
export default SwitchView;
