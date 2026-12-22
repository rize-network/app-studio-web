import React from 'react';
import { Loader } from '../../Loader/Loader';
import { Horizontal } from 'app-studio';

export const TypeLoader = () => (
  <Horizontal justifyContent="space-evenly">
    {(['default', 'quarter', 'dotted'] as const).map((type) => (
      <Loader key={type} type={type} />
    ))}
  </Horizontal>
);
