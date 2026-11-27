import React from 'react';
import { renderToString } from 'react-dom/server';
import { createStyleRegistry, StyleRegistry } from 'app-studio';
import { SettingsPanel } from '@app-studio/components/settings-panel';
import { SignIn } from '@app-studio/components/sign-in';
import { DesignSystemProvider } from '@app-studio/components/theme';

export function renderScreen(
  screen: 'sign-in' | 'settings',
  mode: 'light' | 'dark'
) {
  const registry = createStyleRegistry();
  const html = renderToString(
    <StyleRegistry registry={registry}>
      <DesignSystemProvider mode={mode}>
        {screen === 'sign-in' ? (
          <SignIn onSubmit={async () => {}} />
        ) : (
          <SettingsPanel
            appearance={mode}
            notifications={false}
            onAppearanceChange={() => {}}
            onNotificationsChange={() => {}}
          />
        )}
      </DesignSystemProvider>
    </StyleRegistry>
  );
  return { html, css: registry.getServerStyles() };
}
