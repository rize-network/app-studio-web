import React from 'react';
import { Vertical } from 'app-studio';

import { TextField } from '../TextField';

export const ShapesInput = () => {
  return (
    <Vertical gap={10} width="300px">
      {(['default', 'square', 'rounded', 'pill'] as const).map(
        (shape, index) => (
          <TextField
            key={index}
            name={shape}
            placeholder={shape}
            shape={shape}
            variant="outline"
          />
        )
      )}
    </Vertical>
  );
};
