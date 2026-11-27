import React from 'react';

import { DatePickerProps } from './DatePicker.props';

// `value`/`defaultValue` arrive through ViewProps as
// `string | number | readonly string[]`; a date input only understands a
// `yyyy-MM-dd` string, so anything else falls back to the default.
const toDateString = (value: DatePickerProps['value']): string | undefined =>
  typeof value === 'string' ? value : undefined;

function todayAsDateInputValue() {
  const today = new Date();
  const year = String(today.getFullYear()).padStart(4, '0');
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const useDatePickerState = ({
  value,
  defaultValue,
}: Pick<DatePickerProps, 'value' | 'defaultValue'> = {}) => {
  const [isHovered, setIsHovered] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [date, setDate] = React.useState(
    () =>
      toDateString(value) ??
      toDateString(defaultValue) ??
      todayAsDateInputValue()
  );

  // Controlled usage: when the consumer drives `value`, the bound input value
  // must follow it.
  const controlledValue = toDateString(value);
  React.useEffect(() => {
    if (controlledValue !== undefined) {
      setDate(controlledValue);
    }
  }, [controlledValue]);

  return {
    date,
    setDate,
    isHovered,
    setIsHovered,
    isFocused,
    setIsFocused,
  };
};
