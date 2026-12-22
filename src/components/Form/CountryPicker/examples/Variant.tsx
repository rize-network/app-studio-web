import React from 'react';
import { CountryPicker } from '../../../Form/CountryPicker/CountryPicker';

import { Vertical } from 'app-studio';

export const VariantCountryPicker = () => (
  <Vertical gap={10}>
    {(['outline', 'default', 'none'] as const).map((variant) => (
      <CountryPicker
        key={variant}
        variant={variant}
        label={variant}
        placeholder="Select a country..."
      />
    ))}
  </Vertical>
);
