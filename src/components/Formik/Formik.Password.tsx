import React from 'react';

import { PasswordProps } from '../Form/Password/Password/Password.props';
import { Password } from '../Form/Password/Password';
import { useFormikInput } from './Formik.Hook';

const PasswordComponent: React.FC<PasswordProps> = ({
  visibleIcon,
  hiddenIcon,
  ...props
}) => {
  const formProps = useFormikInput(props, { focusable: true });

  return (
    <Password
      {...formProps}
      name={props.name}
      visibleIcon={visibleIcon}
      hiddenIcon={hiddenIcon}
    />
  );
};

/**
 * To allow users to securely enter sensitive information
 */
export const FormikPassword = PasswordComponent;
