import React from 'react';
import { Vertical } from 'app-studio';
import { ColorInput } from '../ColorInput';

export const VariantsColorInput = () => {
  return (
    <Vertical gap={16} width="300px">
      {(['default', 'outline', 'none'] as const).map((variant) => (
        <ColorInput
          key={variant}
          label={`${
            variant.charAt(0).toUpperCase() + variant.slice(1)
          } Variant`}
          variant={variant}
          placeholder="Select a color"
          defaultValue="color-blue-500"
        />
      ))}
    </Vertical>
  );
};
