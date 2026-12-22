import React from 'react';
import { Card } from '../Card';
import { Text } from 'app-studio';
import { Vertical } from 'app-studio';

export const SizesDemo = () => {
  const sizes = ['sm', 'md', 'lg'] as const;

  return (
    <Vertical gap={20}>
      {sizes.map((size) => (
        <Card key={size} size={size} variant="outlined">
          <Text fontWeight="bold">{size.toUpperCase()} Size</Text>
          <Text color="color-gray-500">This card has {size} padding.</Text>
        </Card>
      ))}
    </Vertical>
  );
};
