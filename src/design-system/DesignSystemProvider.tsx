import React from 'react';
import { designSystemConfigs, DesignSystemConfigId } from './configs';
import {
  DesignSystemProvider as ThemeProvider,
  DesignSystemProviderProps as ThemeProviderProps,
} from './theme';

export interface DesignSystemProviderProps extends ThemeProviderProps {
  configId?: DesignSystemConfigId | string;
}

export const DesignSystemProvider: React.FC<DesignSystemProviderProps> = ({
  config,
  configId,
  ...props
}) => (
  <ThemeProvider
    {...props}
    config={config ?? designSystemConfigs[configId as DesignSystemConfigId]}
  />
);

export {
  useDesignSystem,
  useDesignSystemComponentProps,
  useMergedDesignSystemComponentProps,
} from './theme';
