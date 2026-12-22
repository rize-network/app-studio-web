import React from 'react';
import { Horizontal } from 'app-studio';
import { Toggle } from '../Toggle';
import { View } from 'app-studio';
export const ShapeDemo = () => (
  <Horizontal gap={15}>
    {(['square', 'rounded', 'pill'] as const).map((border, index) => (
      <View position="relative" key={index}>
        <Toggle shape={border}>{border}</Toggle>
      </View>
    ))}
  </Horizontal>
);
