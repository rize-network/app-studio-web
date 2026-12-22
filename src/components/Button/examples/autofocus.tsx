import React from 'react';
import { Button } from '../Button';
import { Horizontal } from 'app-studio';

export const AutoFocusButton = () => (
  <Horizontal gap={10}>
    <Button type="button" autoFocus>
      Button
    </Button>
    <Button>Button</Button>
  </Horizontal>
);
