import React from 'react';
import { Vertical } from 'app-studio';

import { Badge } from '../Badge';
import { View } from 'app-studio';
export const SizeDemo = () => (
  <Vertical gap={10}>
    {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size, index) => (
      <View position="relative" key={index}>
        <Badge content={size} size={size} />
      </View>
    ))}
  </Vertical>
);
