import React from 'react';

import { RadioProps } from '../Form/Radio/Radio/Radio.props';
import { useRadioState } from '../Form/Radio/Radio/Radio.state';
import RadioView from '../Form/Radio/Radio/Radio.view';
import { useFormikInput } from './Formik.Hook';

const RadioComponent: React.FC<RadioProps> = (props) => {
  // The field holds the choice of the group; `props.value` is this option.
  const { value: choice, ...formProps } = useFormikInput(props);
  const radioStates = useRadioState(props);
  return (
    <RadioView
      {...radioStates}
      {...formProps}
      // The name groups the options, for the arrow keys.
      name={props.name}
      value={props.value}
      isChecked={choice === props.value}
    />
  );
};

/**
 * Radio allows users to select one option from a set of choices with Formik integration.
 */
export const FormikRadio = RadioComponent;
