import React from 'react';
import { Vertical } from 'app-studio';
import { Slider } from '../Slider';

export const ShapesDemo = () => {
  const shapes = ['square', 'rounded', 'pill'] as const;

  return (
    <Vertical gap={30} width="100%" maxWidth={400}>
      {shapes.map((shape) => (
        <Slider
          key={shape}
          label={`${shape} Shape`}
          shape={shape}
          value={50}
          showValue
        />
      ))}
    </Vertical>
  );
};
