import React from 'react';
import { Vertical } from 'app-studio';
import { Slider } from '../Slider';

export const SizesDemo = () => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

  return (
    <Vertical gap={30} width="100%" maxWidth={400}>
      {sizes.map((size) => (
        <Slider
          key={size}
          label={`${size.toUpperCase()} Size`}
          size={size}
          value={50}
          showValue
        />
      ))}
    </Vertical>
  );
};
