import React from 'react';
import { Vertical } from 'app-studio';

import { TextArea } from '../TextArea';

export const VariantsArea = () => {
  return (
    <Vertical gap={10} width="300px">
      {(['default', 'outline', 'none'] as const).map((variant, index) => (
        <TextArea
          key={index}
          name={variant}
          placeholder={variant}
          variant={variant}
        />
      ))}
    </Vertical>
  );
};
