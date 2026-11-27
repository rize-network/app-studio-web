import React from 'react';

import { CheckboxProps } from './Checkbox/Checkbox.props';
import { useCheckboxState } from './Checkbox/Checkbox.state';
import CheckboxView from './Checkbox/Checkbox.view';
import { useDesignSystemComponentLayers } from 'src/design-system/theme';

const CheckboxComponent: React.FC<CheckboxProps> = (props) => {
  const { props: mergedProps, themeViews } = useDesignSystemComponentLayers(
    'checkbox',
    props
  );
  const checkboxStates = useCheckboxState(mergedProps);

  return (
    <CheckboxView
      {...checkboxStates}
      {...mergedProps}
      themeViews={themeViews}
    />
  );
};

/**
 * Checkbox allows users to select one or more options from a list of choices.
 */
export const Checkbox = CheckboxComponent;
