import React from 'react';
import { TextField } from '../../../Form/TextField/TextField';

import { Vertical } from 'app-studio';

export const VariantsInput = () => {
  return (
    <Vertical gap={10} width="300px">
      {(['default', 'outline', 'none'] as const).map((variant, index) => (
        <TextField
          key={index}
          name={variant}
          placeholder={variant}
          variant={variant}
        />
      ))}
    </Vertical>
  );
};
