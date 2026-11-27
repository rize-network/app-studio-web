import React from 'react';
import { DesignSystemProvider } from '@app-studio/components/theme';
import { SignIn } from '@app-studio/components/sign-in';
import { SettingsPanel } from '@app-studio/components/settings-panel';
import { Pilot } from './Pilot';

export default function App() {
  return (
    <Pilot
      Provider={DesignSystemProvider}
      SignIn={SignIn}
      SettingsPanel={SettingsPanel}
    />
  );
}
