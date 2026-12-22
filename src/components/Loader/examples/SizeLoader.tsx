import React from 'react';
import { Loader } from '../../Loader/Loader';
import { Vertical } from 'app-studio';

export const SizeLoader = () => (
  <Vertical flexWrap="nowrap">
    {(['xs', 'sm', 'md', 'lg', 'xl'] as const).map((size) => (
      <Loader key={size} size={size} />
    ))}
  </Vertical>
);
