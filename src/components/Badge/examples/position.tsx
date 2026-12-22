import React from 'react';
import { Badge } from '../Badge';
import { View } from 'app-studio';
import { Horizontal } from 'app-studio';

export const PositionDemo = () => (
  <Horizontal gap={10}>
    {(['top-right', 'top-left', 'bottom-right', 'bottom-left'] as const).map(
      (position, index) => (
        <View
          key={index}
          position="relative"
          height="100px"
          width="200px"
          backgroundColor="color-warmGray-100"
        >
          <Badge position={position} content={position} />
        </View>
      )
    )}
  </Horizontal>
);
