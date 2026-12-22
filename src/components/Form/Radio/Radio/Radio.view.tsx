import React from 'react';
import {
  Center,
  Horizontal,
  Input,
  Presence,
  Text,
  Typography,
  Vertical,
  View,
} from 'app-studio';
import { Label } from '../../../Form/Label/Label';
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
  OVERLAY_MOTION,
  useComponentMotion,
} from '../../../../design-system/motion';

const RADIO_CHOICE = 'app-studio:radio-choice';

const RADIO_DOT_ENTER = {
  from: { opacity: 0, scale: 0.45 },
  duration: 'fast' as const,
  ease: 'spring' as const,
};

const RADIO_DOT_EXIT = {
  from: { opacity: 0, scale: 0.45 },
  duration: 'fast' as const,
  ease: 'out' as const,
};

// Defines the `RadioView` functional React component, responsible for rendering the visual representation of a radio button. It accepts various props to control its appearance, behavior, and state.
//
// **Parameters:**
// - `id`: A unique identifier for the radio input element.
// - `icon`: An optional icon to display alongside the radio.
// - `name`: The name attribute for the radio input, essential for grouping radio buttons.
// - `label`: The text label displayed next to the radio button.
// - `value`: The current value associated with this specific radio button.
// - `isChecked`: A boolean indicating if the radio button is currently checked (controlled state).
// - `onChange`: Callback function triggered when the radio button's checked state changes.
// - `onValueChange`: Another callback function for when the radio button's value is selected.
// - `shadow`: Custom shadow styles to apply to the radio button.
// - `labelPosition`: Specifies where the label should be positioned ('right' or 'left') relative to the radio icon.
// - `size`: Defines the predefined size of the radio button ('sm', 'md', 'lg').
// - `error`: A boolean or string indicating an error state, which applies error styling.
// - `isSelected`: An internal state variable indicating if the radio is selected (potentially for uncontrolled components).
// - `isHovered`: An internal state variable indicating if the radio is currently hovered over.
// - `isDisabled`: A boolean that disables interaction with the radio button.
// - `isReadOnly`: A boolean that makes the radio button unchangeable by the user.
// - `defaultIsSelected`: The initial selected state for an uncontrolled radio button.
// - `setIsSelected`: A setter function to update the `isSelected` state.
// - `setIsHovered`: A setter function to update the `isHovered` state.
// - `views`: An object allowing custom style overrides for specific parts of the radio (e.g., `radio` or `label`).
// - `infoText`: Supplemental text displayed below the main label.
// - `helperText`: Additional helper text for the radio input.
// - `...props`: Any other standard HTML attributes passed to the root element.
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
  const generatedId = React.useId();
  const radioId = id ?? generatedId;
  const [isFocused, setIsFocused] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const { reduced, transition } = useComponentMotion(disableMotion);
  // Handles the hover event for the radio button. This function toggles the `isHovered` state, which can be used to apply hover-specific styles.
  const handleHover = () => setIsHovered(!isHovered);
  const canInteract = !isReadOnly && !isDisabled;
  // Manages the click/change event for the radio button. If the radio is not disabled or read-only, it updates the internal selected state and triggers the provided `onChange` or `onValueChange` callbacks with the radio's current `value`.
  const handleChange = () => {
    if (canInteract) {
      if (setIsSelected) setIsSelected(true);
      // Told now, so that React shows both changes at once.
      if (name && inputRef.current)
        document.dispatchEvent(
          new CustomEvent(RADIO_CHOICE, { detail: inputRef.current })
        );
      // `value` is optional on RadioProps; a radio without one reports ''
      // rather than handing callers an `undefined` they have to narrow.
      if (onChange) onChange(value ?? '');
      if (onValueChange) onValueChange(value ?? '');
    }
  };
  // Given by the parent, the choice is the parent's.
  const checked = isChecked ?? isSelected;
  // The browser unchecks the other radios of the same name; the state follows.
  React.useEffect(() => {
    if (!name || !isSelected || isChecked !== undefined) return;
    const onChoice = (event: Event) => {
      const other = (event as CustomEvent<HTMLInputElement>).detail;
      const own = inputRef.current;
      if (
        own &&
        other !== own &&
        other.name === name &&
        other.form === own.form
      )
        setIsSelected(false);
    };
    document.addEventListener(RADIO_CHOICE, onChoice);
    return () => document.removeEventListener(RADIO_CHOICE, onChoice);
  }, [name, isSelected, isChecked, setIsSelected]);
  // Determines the visual variant of the radio button based on whether it is `isChecked` (controlled) or `isSelected` (internal state). This variant ('selected' or 'unselected') is then used to apply distinct base styles.
  const variant = checked ? 'selected' : 'unselected';
  // Calculates the dynamic styles for the radio button's container based on its current state (error, disabled, hovered) and the determined `variant`. This allows for visual feedback specific to the interaction state.
  const stateStyle = error
    ? StateStyles.error[variant]
    : isDisabled
    ? StateStyles.disabled[variant]
    : isHovered
    ? StateStyles.hover[variant]
    : {};
  // Calculates the dynamic styles for the inner dot of the radio button based on its current state (error, disabled, hovered) and the determined `variant`. This applies visual feedback to the dot itself.
  const dotStateStyle = error
    ? DotStateStyles.error[variant]
    : isDisabled
    ? DotStateStyles.disabled[variant]
    : isHovered
    ? DotStateStyles.hover[variant]
    : {};
  // A comprehensive style object consolidating all styling properties for the radio component, including base styles, state-dependent styles, and custom overrides. It defines styles for the `container`, the `radio` circle, and the inner `dot`.
  const radioStyle = {
    container: {
      gap: 8,
      display: 'flex' as const,
      height: 'fit-content',
      flexDirection: 'column' as const,
      width: 'fit-content',
      selected: {
        borderColor: 'theme-primary',
      },
      color: error ? 'theme-error' : isDisabled ? 'color-gray-400' : 'inherit',
      cursor: isDisabled ? 'not-allowed' : isReadOnly ? 'default' : 'pointer',
      opacity: isDisabled ? 0.6 : 1,
      transition: transition('fast'),
      ...views['label'],
    },
    radio: {
      ...VariantStyles[variant],
      ...stateStyle,
      borderRadius: '50%',
      selected: {
        backgroundColor: 'theme-primary',
      },
      backgroundColor: 'color-white',
      ...Sizes[size],
      transition: transition('fast'),
      ...shadow,
      ...views['radio'],
    },
    dot: {
      ...DotStyles[variant],
      ...dotStateStyle,
      borderRadius: '50%',
      ...DotSizes[size],
      transition: transition('fast'),
    },
  };
  const infoTextId = `${radioId}-info`;
  const errorId = `${radioId}-error`;
  const describedBy =
    [infoText ? infoTextId : '', error ? errorId : '']
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <MotionScope disableMotion={disableMotion}>
      <Vertical {...radioStyle.container}>
        <Label
          htmlFor={radioId}
          onMouseEnter={handleHover}
          onMouseLeave={handleHover}
          size={Typography.fontSizes[size]}
          cursor="inherit"
        >
          <Horizontal gap={12} alignItems="center">
            {labelPosition === 'left' && label && (
              <Text size={size} fontWeight="500" {...views?.label}>
                {label}
              </Text>
            )}
            <Center
              position="relative"
              data-radio-ring=""
              data-state={checked ? 'checked' : 'unchecked'}
              interactive={canInteract && !reduced ? 'press' : undefined}
              {...radioStyle.radio}
              {...(isFocused
                ? {
                    outline: 'none',
                    boxShadow: '0 0 0 2px white, 0 0 0 4px theme-primary',
                  }
                : {})}
            >
              {/* Real control: a transparent input covering the visible circle,
                  so the element found by role/name is the one that receives
                  clicks — and `name` gives native radio-group arrow-key moves */}
              <Input
                ref={inputRef}
                type="radio"
                id={radioId}
                name={name}
                value={value ?? ''}
                checked={checked}
                onChange={handleChange}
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
              <Presence
                show={checked}
                enter={RADIO_DOT_ENTER}
                exit={RADIO_DOT_EXIT}
                unmountOnExit
              >
                <View
                  data-radio-dot=""
                  pointerEvents="none"
                  {...radioStyle.dot}
                />
              </Presence>
            </Center>
            {labelPosition === 'right' && label && (
              <Text size={size} fontWeight="500" {...views?.label}>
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
            marginLeft={labelPosition === 'left' ? 0 : 36}
            color="color-gray-500"
            size="sm"
            fontWeight="400"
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
            marginTop={4}
            marginHorizontal={0}
            color="theme-error"
            fontWeight="500"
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
export default RadioView;
