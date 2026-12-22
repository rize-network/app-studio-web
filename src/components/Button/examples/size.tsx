import React from 'react';
import { Button } from '../Button';
import { Vertical } from 'app-studio';

export const ButtonSizes = () => (
  <Vertical gap={10}>
    {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size, index) => (
      <Button key={index} size={size}>
        Button {size.toUpperCase()}
      </Button>
    ))}
  </Vertical>
);
