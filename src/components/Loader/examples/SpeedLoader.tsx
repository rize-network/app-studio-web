import React from 'react';
import { Loader } from '../../Loader/Loader';
import { Horizontal } from 'app-studio';

export const SpeedLoader = () => (
  <Horizontal justifyContent="space-evenly">
    {(['slow', 'normal', 'fast'] as const).map((speed) => (
      <Loader key={speed} speed={speed} />
    ))}
  </Horizontal>
);
