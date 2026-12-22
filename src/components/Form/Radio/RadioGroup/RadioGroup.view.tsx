import React from 'react';
import { RadioGroupViewProps } from './RadioGroup.props';
import { RadioProps } from '../Radio/Radio.props';
import { Vertical, Horizontal, Text } from 'app-studio';
import {
  OVERLAY_MOTION,
  useComponentMotion,
} from '../../../../design-system/motion';
// Defines the `RadioGroupView` functional component, responsible for rendering the visual structure of the radio group, including its label, helper text, and the layout of its radio children.
const RadioGroupView: React.FC<RadioGroupViewProps> = ({
  children,
  name,
  label,
  helperText,
  error,
  selectedValue,
  setSelectedValue,
  direction = 'vertical',
  spacing = 8,
  isDisabled = false,
  isReadOnly = false,
  disableMotion = false,
  views = { container: {}, label: {}, helperText: {} },
  onChange,
  value,
  defaultValue,
  ...props
}) => {
  const { reduced, transition } = useComponentMotion(disableMotion);
  // Dynamically selects the layout container (`Vertical` or `Horizontal`) based on the `direction` prop to arrange the radio buttons within the group.
  const generatedId = React.useId();
  const Container = direction === 'vertical' ? Vertical : Horizontal;
  // Processes each child element (expected to be `Radio` components) to inject common props such as `name`, `isChecked`, `isDisabled`, `isReadOnly`, and a unified `onChange` handler, ensuring proper group functionality.
  const processedChildren = React.Children.map(children, (child) => {
    if (React.isValidElement<RadioProps>(child)) {
      const radioProps: Partial<RadioProps> = {
        // The arrow keys move between radios that share a name.
        name: name ?? child.props.name ?? generatedId,
        isChecked: child.props.value === selectedValue,
        isDisabled: isDisabled || child.props.isDisabled,
        isReadOnly: isReadOnly || child.props.isReadOnly,
        disableMotion: disableMotion || child.props.disableMotion,
        onChange: (value: string) => {
          setSelectedValue(value);
          if (child.props.onChange) {
            child.props.onChange(value);
          }
        },
      };
      return React.cloneElement(child, radioProps);
    }
    return child;
  });
  const labelId = `${generatedId}-label`;
  const helperTextId = `${generatedId}-helper`;
  const hasHelper = Boolean(helperText || error);
  return (
    <Vertical
      gap={spacing}
      width="100%"
      role="radiogroup"
      aria-labelledby={label ? labelId : undefined}
      aria-describedby={hasHelper ? helperTextId : undefined}
      aria-invalid={error ? true : undefined}
      {...views.container}
      {...props}
    >
      {label && (
        <Text
          id={labelId}
          fontWeight="600"
          fontSize="14px"
          color={error ? 'theme-error' : 'inherit'}
          marginBottom={4}
          {...views.label}
        >
          {label}
        </Text>
      )}
      <Container gap={spacing}>{processedChildren}</Container>
      {hasHelper && (
        <Text
          id={helperTextId}
          fontWeight={error ? '500' : '400'}
          fontSize="14px"
          lineHeight="20px"
          color={error ? 'theme-error' : 'color-gray-500'}
          marginTop={4}
          enter={error && !reduced ? OVERLAY_MOTION.feedbackEnter : undefined}
          transition={transition('fast')}
          {...views.helperText}
        >
          {error || helperText}
        </Text>
      )}
    </Vertical>
  );
};
export default RadioGroupView;
