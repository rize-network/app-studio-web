import React from 'react';
import { Horizontal } from 'app-studio';
import { Badge } from '../Badge';
import { View } from 'app-studio';
export const ShapeDemo = () => (
  <Horizontal gap={15}>
    {(['square', 'rounded', 'pill'] as const).map((shape, index) => (
      <View position="relative" key={index}>
        <Badge content={shape} shape={shape} />
      </View>
    ))}
  </Horizontal>
);
