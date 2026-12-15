import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Center,
  Vertical,
  Horizontal,
  Presence,
  ViewProps,
} from 'app-studio';
import { HelperText } from '../../Input/HelperText/HelperText';
import { SliderViewProps } from './Slider.props';
import {
  SliderSizes,
  SliderShapes,
  SliderVariants,
  ThumbSizes,
  EnhancedSliderSizes,
  OrientationStyles,
} from './Slider.style';
import {
  getPopoverMotion,
  MotionScope,
  useComponentMotion,
} from 'src/design-system/motion';

const isRawCssColor = (value?: unknown) =>
  typeof value === 'string' &&
  (/^(#|rgb\(|rgba\(|hsl\(|hsla\(|var\()/.test(value) ||
    ['black', 'currentColor', 'inherit', 'transparent', 'white'].includes(
      value
    ));

const colorStyleProp = (
  property: string,
  value: ViewProps['backgroundColor']
) =>
  isRawCssColor(value)
    ? { style: { [property]: value } }
    : { [property]: value };

// Defines the SliderView functional component, which renders the visual representation of the slider, memoized for performance to prevent unnecessary re-renders.
export const SliderView: React.FC<SliderViewProps> = React.memo(
  ({
    min = 0,
    max = 100,
    step = 1,
    currentValue,
    stepValues,
    shape = 'rounded',
    size = 'md',
    variant = 'default',
    orientation = 'horizontal',
    isDisabled = false,
    showValue = false,
    showTooltip = false,
    backgroundColor = 'theme-primary',
    label,
    helperText,
    themeMode: elementMode,
    shadow = {},
    isDragging,
    isHovered,
    setIsHovered,
    trackRef,
    thumbRef,
    handleThumbMouseDown,
    handleTrackMouseDown,
    handleKeyDown,
    thumbPositionPercent,
    ariaLabel = 'Slider',
    disableMotion = false,
    views = {
      container: {},
      track: {},
      progress: {},
      filledTrack: {},
      thumb: {},
      label: {},
      valueLabel: {},
      stepMarks: {},
      tooltip: {},
    },
    onChange,
    onDrag,
    value,
    defaultValue,
    ...props
  }) => {
    const [isFocused, setIsFocused] = useState(false);
    const { reduced } = useComponentMotion(disableMotion);
    // Assigns the `backgroundColor` prop to `themeColor` for consistent styling across different parts of the slider.
    const themeColor = backgroundColor;
    // Defines a standard color to be used when the slider is in a disabled state.
    const disabledColor = 'theme-disabled';
    // Determines the default background color of the slider track based on the selected `variant` from `SliderVariants`.
    const trackColor = SliderVariants[variant].backgroundColor as string;
    // Sets the color for the active or filled portion of the track, defaulting to `disabledColor` if the slider is `isDisabled`.
    const activeTrackColor = isDisabled ? disabledColor : themeColor;
    // A boolean flag indicating whether the slider's `orientation` is set to 'vertical', influencing layout and styling.
    const isVertical = orientation === 'vertical';
    // Calculates the track's cross-axis size and the thumb's size based on the slider's `size` property, with fallbacks to default values.
    const { trackCrossAxisSize, thumbSize } = EnhancedSliderSizes[size] || {
      trackCrossAxisSize: SliderSizes[size].height as number,
      thumbSize: (ThumbSizes[size].width as number) || 16,
    };

    const fillFraction = Math.min(1, Math.max(0, thumbPositionPercent / 100));
    const fillTransition =
      isDragging || reduced
        ? false
        : {
            duration: 'fast' as const,
            ease: 'out' as const,
            properties: ['transform'],
          };
    const thumbScale =
      isDisabled || reduced
        ? 1
        : isDragging
        ? 1.1
        : isHovered || isFocused
        ? 1.05
        : 1;
    const thumbTransition =
      isDragging || reduced
        ? false
        : {
            duration: 'fast' as const,
            ease: 'out' as const,
            properties: ['transform', 'opacity'],
          };
    const tooltipMotion = useMemo(
      () => getPopoverMotion(isVertical ? 'right' : 'top', 4),
      [isVertical]
    );
    const tooltipVisible = Boolean(
      showTooltip && (isHovered || isDragging || isFocused)
    );

    // Defines the JSX structure for a 'legacy' slider view, typically used for horizontal sliders without advanced tooltip functionality.
    const legacyView = (
      <Vertical width="100%" gap={8} {...views.container} {...props}>
        {label && (
          <Horizontal justifyContent="space-between" alignItems="center">
            <Text fontSize={14} fontWeight={500} {...views.label}>
              {label}
            </Text>
            {showValue && (
              <Text fontSize={14} color="color-gray-500" {...views.valueLabel}>
                {currentValue}
              </Text>
            )}
          </Horizontal>
        )}
        <View
          ref={trackRef}
          data-slider-track=""
          position="relative"
          cursor={isDisabled ? 'not-allowed' : 'pointer'}
          opacity={isDisabled ? 0.6 : 1}
          onMouseDown={handleTrackMouseDown}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          {...SliderSizes[size]}
          borderRadius={SliderShapes[shape]}
          backgroundColor={trackColor}
          {...SliderVariants[variant]}
          {...shadow}
          {...views.track}
        >
          {stepValues && stepValues.length > 0 && (
            <>
              {stepValues.map((stepValue) => {
                const stepPercentage = ((stepValue - min) / (max - min)) * 100;
                return (
                  <View
                    key={stepValue}
                    position="absolute"
                    top="50%"
                    left={`${stepPercentage}%`}
                    transform="translate(-50%, -50%)"
                    width={4}
                    height={4}
                    borderRadius="50%"
                    zIndex={1}
                    {...colorStyleProp('backgroundColor', activeTrackColor)}
                    {...views.stepMarks}
                  />
                );
              })}
            </>
          )}
          <View
            position="absolute"
            top={0}
            left={0}
            width="100%"
            height="100%"
            borderRadius={SliderShapes[shape]}
            transition={fillTransition}
            {...colorStyleProp('backgroundColor', activeTrackColor)}
            style={{
              ...colorStyleProp('backgroundColor', activeTrackColor).style,
              transformOrigin: 'left center',
              transform: `scaleX(${fillFraction})`,
            }}
            {...views.progress}
            {...views.filledTrack}
          />
          <View
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            left={0}
            pointerEvents="none"
            zIndex={2}
            transition={fillTransition}
            style={{
              transform: `translate3d(${thumbPositionPercent}%, 0, 0)`,
            }}
          >
            <View
              ref={thumbRef}
              role="slider"
              tabIndex={isDisabled ? -1 : 0}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={currentValue}
              aria-orientation={orientation}
              aria-disabled={isDisabled}
              aria-label={ariaLabel}
              data-dragging={isDragging ? '' : undefined}
              position="absolute"
              top="50%"
              left={0}
              pointerEvents="auto"
              borderRadius="50%"
              backgroundColor="color-white"
              boxShadow={
                isFocused
                  ? '0 0 0 2px #ffffff, 0 0 0 4px rgba(59, 130, 246, 0.45)'
                  : '0 2px 4px rgba(0, 0, 0, 0.2)'
              }
              borderWidth={2}
              borderStyle="solid"
              transition={thumbTransition}
              {...colorStyleProp('borderColor', activeTrackColor)}
              transform={`translate(-50%, -50%) scale(${thumbScale})`}
              onMouseDown={handleThumbMouseDown}
              onTouchStart={handleThumbMouseDown}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              {...ThumbSizes[size]}
              {...views.thumb}
            >
              <Presence
                show={tooltipVisible}
                enter={tooltipMotion.enter}
                exit={tooltipMotion.exit}
                unmountOnExit
              >
                <View
                  position="absolute"
                  bottom="100%"
                  left="50%"
                  transform="translateX(-50%)"
                  marginBottom={8}
                  padding="4px 8px"
                  backgroundColor="color-black"
                  color="color-white"
                  borderRadius={4}
                  fontSize={12}
                  whiteSpace="nowrap"
                  zIndex={3}
                  aria-hidden={!tooltipVisible || undefined}
                  {...views.tooltip}
                >
                  <Text {...views.tooltip?.text}>
                    {currentValue?.toFixed(step < 1 ? 1 : 0)}
                  </Text>
                </View>
              </Presence>
            </View>
          </View>
        </View>
        {helperText && <HelperText>{helperText}</HelperText>}
      </Vertical>
    );
    const enhancedView = (
      <Center
        {...OrientationStyles[orientation]}
        position="relative"
        onMouseEnter={() => !isDisabled && setIsHovered(true)}
        onMouseLeave={() => !isDisabled && setIsHovered(false)}
        {...props}
        {...views?.container}
      >
        {label && (
          <Horizontal
            justifyContent="space-between"
            alignItems="center"
            marginBottom={8}
            width="100%"
          >
            <Text fontSize={14} fontWeight={500} {...views.label}>
              {label}
            </Text>
            {showValue && (
              <Text fontSize={14} color="color-gray-500" {...views.valueLabel}>
                {currentValue}
              </Text>
            )}
          </Horizontal>
        )}
        <View
          ref={trackRef}
          data-slider-track=""
          position="relative"
          borderRadius={trackCrossAxisSize / 2}
          backgroundColor={isDisabled ? disabledColor : trackColor}
          cursor={isDisabled ? 'not-allowed' : 'pointer'}
          width={isVertical ? `${trackCrossAxisSize}px` : '100%'}
          height={isVertical ? '100%' : `${trackCrossAxisSize}px`}
          onMouseDown={handleTrackMouseDown}
          onTouchStart={handleTrackMouseDown}
          {...views?.track}
        >
          {stepValues && stepValues.length > 0 && (
            <>
              {stepValues.map((stepValue) => {
                const stepPercentage = ((stepValue - min) / (max - min)) * 100;
                return (
                  <View
                    key={stepValue}
                    position="absolute"
                    width={4}
                    height={4}
                    borderRadius="50%"
                    backgroundColor={activeTrackColor}
                    zIndex={1}
                    {...(isVertical
                      ? {
                          bottom: `${stepPercentage}%`,
                          left: '50%',
                          transform: 'translate(-50%, 50%)',
                        }
                      : {
                          left: `${stepPercentage}%`,
                          top: '50%',
                          transform: 'translate(-50%, -50%)',
                        })}
                    {...views.stepMarks}
                  />
                );
              })}
            </>
          )}
          <View
            position="absolute"
            top={0}
            left={0}
            width="100%"
            height="100%"
            borderRadius={trackCrossAxisSize / 2}
            transition={fillTransition}
            {...colorStyleProp('backgroundColor', activeTrackColor)}
            style={{
              ...colorStyleProp('backgroundColor', activeTrackColor).style,
              transformOrigin: isVertical ? 'bottom center' : 'left center',
              transform: isVertical
                ? `scaleY(${fillFraction})`
                : `scaleX(${fillFraction})`,
            }}
            {...views?.filledTrack}
            {...views?.progress}
          />
          <View
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            left={0}
            pointerEvents="none"
            zIndex={2}
            transition={fillTransition}
            style={{
              transform: isVertical
                ? `translate3d(0, -${thumbPositionPercent}%, 0)`
                : `translate3d(${thumbPositionPercent}%, 0, 0)`,
            }}
          >
            <View
              ref={thumbRef}
              role="slider"
              tabIndex={isDisabled ? -1 : 0}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={currentValue}
              aria-orientation={orientation}
              aria-disabled={isDisabled}
              aria-label={ariaLabel}
              data-dragging={isDragging ? '' : undefined}
              position="absolute"
              pointerEvents="auto"
              width={`${thumbSize}px`}
              height={`${thumbSize}px`}
              borderRadius="50%"
              borderWidth={2}
              borderStyle="solid"
              borderColor="color-white"
              boxShadow={
                isFocused
                  ? '0 0 0 2px #ffffff, 0 0 0 4px rgba(59, 130, 246, 0.45)'
                  : '0 1px 3px rgba(0, 0, 0, 0.2)'
              }
              cursor={
                isDisabled ? 'not-allowed' : isDragging ? 'grabbing' : 'grab'
              }
              transform={
                isVertical
                  ? `translate(-50%, 50%) scale(${thumbScale})`
                  : `translate(-50%, -50%) scale(${thumbScale})`
              }
              transition={thumbTransition}
              {...colorStyleProp('backgroundColor', activeTrackColor)}
              {...(isVertical
                ? {
                    left: '50%',
                    bottom: 0,
                  }
                : {
                    top: '50%',
                    left: 0,
                  })}
              onMouseDown={handleThumbMouseDown}
              onTouchStart={handleThumbMouseDown}
              onKeyDown={handleKeyDown}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              {...views?.thumb}
            >
              <Presence
                show={tooltipVisible}
                enter={tooltipMotion.enter}
                exit={tooltipMotion.exit}
                unmountOnExit
              >
                <View
                  position="absolute"
                  padding="4px 8px"
                  backgroundColor={'color-black'}
                  color={'color-white'}
                  borderRadius="4px"
                  whiteSpace="nowrap"
                  zIndex={3}
                  aria-hidden={!tooltipVisible || undefined}
                  {...(isVertical
                    ? {
                        left: '100%',
                        marginLeft: '8px',
                        bottom: '0',
                        transform: 'translateY(50%)',
                      }
                    : {
                        bottom: '100%',
                        left: '50%',
                        marginBottom: '8px',
                        transform: 'translateX(-50%)',
                      })}
                  {...views?.tooltip}
                >
                  <Text {...views?.tooltip?.text}>
                    {currentValue?.toFixed(step < 1 ? 1 : 0)}
                  </Text>
                </View>
              </Presence>
            </View>
          </View>
        </View>
        {helperText && <HelperText marginTop={8}>{helperText}</HelperText>}
      </Center>
    );
    return (
      <MotionScope disableMotion={disableMotion}>
        {isVertical || showTooltip ? enhancedView : legacyView}
      </MotionScope>
    );
  }
);
