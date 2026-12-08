import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SettingsPanel } from '@app-studio/components/settings-panel';
import { SignIn } from '@app-studio/components/sign-in';
import { DesignSystemProvider } from '@app-studio/components/theme';

function App() {
  const [appearance, setAppearance] = useState('light');
  const [notifications, setNotifications] = useState(false);
  const [reminders, setReminders] = useState(false);
  const [screen, setScreen] = useState<'settings' | 'sign-in'>('settings');
  const mode =
    appearance === 'system'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
      : appearance === 'dark'
      ? 'dark'
      : 'light';

  return (
    <DesignSystemProvider mode={mode}>
      <main
        style={{
          boxSizing: 'border-box',
          minHeight: '100vh',
          margin: -8,
          backgroundColor: 'var(--theme-canvas)',
          color: 'var(--theme-text)',
          padding: 24,
          maxWidth: '100vw',
        }}
      >
        <h1>App Studio settings QA</h1>
        <nav
          aria-label="Pilot screens"
          style={{ display: 'flex', gap: 12, marginBottom: 16 }}
        >
          <button type="button" onClick={() => setScreen('sign-in')}>
            Sign-in screen
          </button>
          <button type="button" onClick={() => setScreen('settings')}>
            Settings screen
          </button>
        </nav>
        <div style={{ maxWidth: 480 }}>
          {screen === 'settings' ? (
            <SettingsPanel
              appearance={appearance}
              onAppearanceChange={setAppearance}
              notifications={notifications}
              onNotificationsChange={setNotifications}
              reminders={{ enabled: reminders, onChange: setReminders }}
            />
          ) : (
            <SignIn
              onSubmit={() => {
                throw new Error('Demo rejection');
              }}
            />
          )}
        </div>
      </main>
    </DesignSystemProvider>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
