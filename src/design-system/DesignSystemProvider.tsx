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
  stylePrecedence = 'legacy',
  ...props
}) => (
  <ThemeProvider
    {...props}
    stylePrecedence={stylePrecedence}
    config={config ?? designSystemConfigs[configId as DesignSystemConfigId]}
  />
);

export {
  useDesignSystem,
  useDesignSystemComponentProps,
  useDesignSystemComponentLayers,
  useMergedDesignSystemComponentProps,
} from './theme';
