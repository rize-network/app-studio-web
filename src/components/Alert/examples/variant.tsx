import React from 'react';
import { Horizontal } from 'app-studio';
import { Alert } from '../Alert';

export const VariantDemo = () => (
  <Horizontal gap={10}>
    {(['default', 'info', 'warning', 'success', 'error'] as const).map(
      (color, index) => (
        <Alert
          key={index}
          variant={color}
          title={'Heads Up!'}
          description={'You can add components to your app using the cli.'}
        />
      )
    )}
  </Horizontal>
);
