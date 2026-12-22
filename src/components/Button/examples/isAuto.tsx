import React from 'react';
import { Button } from '../Button';
import { Horizontal } from 'app-studio';

export const BorderedButtons = () => (
  <Horizontal gap={15}>
    {(['square', 'rounded', 'pill'] as const).map((border, index) => (
      <Button key={index} shape={border}>
        {border}
      </Button>
    ))}
  </Horizontal>
);
