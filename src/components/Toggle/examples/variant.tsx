import React from 'react';
import { Toggle } from '../Toggle';
import { Vertical } from 'app-studio';

export const VariantDemo = () => (
  <Vertical gap={15}>
    {(['outline', 'link', 'ghost'] as const).map((variant, index) => (
      <Toggle key={index} variant={variant}>
        {variant}
      </Toggle>
    ))}
  </Vertical>
);
