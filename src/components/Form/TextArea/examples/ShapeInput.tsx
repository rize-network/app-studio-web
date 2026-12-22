import React from 'react';
import { Vertical } from 'app-studio';

import { TextArea } from '../TextArea';

export const ShapesArea = () => {
  return (
    <Vertical gap={10} width="300px">
      {(['default', 'square', 'rounded'] as const).map((shape, index) => (
        <TextArea
          key={index}
          name={shape}
          placeholder={shape}
          shape={shape}
          variant="outline"
        />
      ))}
    </Vertical>
  );
};
