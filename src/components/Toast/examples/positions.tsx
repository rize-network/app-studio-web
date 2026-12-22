import React from 'react';
import { Horizontal } from 'app-studio';
import { Button } from '../../Button/Button';
import { Toast } from '../Toast';

const positions = [
  'top-left',
  'top',
  'top-right',
  'bottom-left',
  'bottom',
  'bottom-right',
] as const;

export const ToastPositions = () => (
  <Horizontal gap={10} flexWrap="wrap">
    {positions.map((position) => (
      <Button
        key={position}
        variant="outline"
        onClick={() =>
          Toast.info('Project saved', `Shown at ${position}.`, { position })
        }
      >
        {position}
      </Button>
    ))}
  </Horizontal>
);
