import React from 'react';

import { CheckboxProps, CheckboxViewProps } from './Checkbox.props';

export const useCheckboxState = ({
  defaultIsSelected = false,
}: CheckboxProps) => {
  const [isHovered, setIsHovered] = React.useState(false);
  const [isSelected, setIsSelected] =
    React.useState<boolean>(defaultIsSelected);

  return {
    isHovered,
    setIsHovered,
    isSelected,
    setIsSelected,
  };
};

export function getCheckboxSelection({
  isChecked,
  isSelected,
  isReadOnly,
  isDisabled,
  onChange,
  onValueChange,
  setIsSelected,
}: Pick<
  CheckboxViewProps,
  | 'isChecked'
  | 'isSelected'
  | 'isReadOnly'
  | 'isDisabled'
  | 'onChange'
  | 'onValueChange'
  | 'setIsSelected'
>) {
  const checked = Boolean(isChecked ?? isSelected);

  function toggle() {
    if (isReadOnly || isDisabled) return;
    const next = !checked;
    if (isChecked == null) setIsSelected?.(next);
    onChange?.(next);
    onValueChange?.(next);
  }

  return { checked, toggle };
}
