import React from 'react';
import { SettingsPanel } from '@app-studio/components/settings-panel';
import { DesignSystemProvider } from '@app-studio/components/theme';

export function Screen({ mode, ...settings }) {
  return (
    <DesignSystemProvider mode={mode}>
      <SettingsPanel {...settings} />
    </DesignSystemProvider>
  );
}
