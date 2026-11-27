import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Screen } from 'benchmark-screen';

declare const __BENCH_SETTINGS__: boolean;

function Benchmark() {
  const [dark, setDark] = useState(false);
  const [appearance, setAppearance] = useState('light');
  const [notifications, setNotifications] = useState(false);
  const mode = (__BENCH_SETTINGS__ ? appearance === 'dark' : dark)
    ? 'dark'
    : 'light';
  async function onSubmit() {
    await new Promise((done) => setTimeout(done, 250));
    throw new Error('Demo rejection');
  }

  return (
    <main
      className={mode}
      style={{
        margin: 'auto',
        maxWidth: 360,
        padding: 20,
        color: mode === 'dark' ? '#fafafa' : '#171717',
        background: mode === 'dark' ? '#171717' : '#fff',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {!__BENCH_SETTINGS__ && (
        <label>
          <input
            type="checkbox"
            checked={dark}
            onChange={(event) => setDark(event.target.checked)}
          />
          Dark theme
        </label>
      )}
      <h1>{__BENCH_SETTINGS__ ? 'Account settings' : 'Account access'}</h1>
      {__BENCH_SETTINGS__ ? (
        <Screen
          mode={mode}
          appearance={appearance}
          notifications={notifications}
          onAppearanceChange={setAppearance}
          onNotificationsChange={setNotifications}
        />
      ) : (
        <Screen mode={mode} onSubmit={onSubmit} />
      )}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<Benchmark />);
