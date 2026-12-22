import React from 'react';
import { Vertical } from 'app-studio';

import { Badge } from '../Badge';
import { View } from 'app-studio';
export const VariantDemo = () => (
  <Vertical gap={15}>
    {(['filled', 'outline', 'link', 'ghost'] as const).map((variant, index) => (
      <View position={'relative'} key={index}>
        <Badge content={variant} variant={variant} />
      </View>
    ))}
  </Vertical>
);
