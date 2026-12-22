import React from 'react';
import { Vertical } from 'app-studio';
import { ColorInput } from '../ColorInput';

export const SizesColorInput = () => {
  return (
    <Vertical gap={16} width="300px">
      {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
        <ColorInput
          key={size}
          label={`Size ${size.toUpperCase()}`}
          size={size}
          placeholder="Select a color"
          defaultValue="color-green-500"
        />
      ))}
    </Vertical>
  );
};
