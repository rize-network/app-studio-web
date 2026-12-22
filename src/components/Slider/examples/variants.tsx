import React from 'react';
import { Vertical } from 'app-studio';
import { Slider } from '../Slider';

export const VariantsDemo = () => {
  const variants = ['default', 'outline'] as const;

  return (
    <Vertical gap={30} width="100%" maxWidth={400}>
      {variants.map((variant) => (
        <Slider
          key={variant}
          label={`${variant} Variant`}
          variant={variant}
          value={50}
          showValue
        />
      ))}
    </Vertical>
  );
};
