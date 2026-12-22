import React from 'react';
import { CountryPicker } from '../../../Form/CountryPicker/CountryPicker';

import { Vertical } from 'app-studio';

export const ShapeCountryPicker = () => (
  <Vertical gap={10}>
    {(['default', 'square', 'rounded', 'pill'] as const).map((shape) => (
      <CountryPicker
        key={shape}
        label={shape}
        shape={shape}
        placeholder="Select a country..."
      />
    ))}
  </Vertical>
);
