import React from 'react';
import { SettingsControls } from './settings-native-controls';
import './tailwind-engine.css';

export function Screen({ mode, ...settings }) {
  return (
    <section
      aria-labelledby="settings-title"
      style={{ colorScheme: mode }}
      className="flex flex-col gap-3 rounded-xl border border-solid border-[#767676] bg-white p-4 text-[#171717] dark:border-[#a3a3a3] dark:bg-[#262626] dark:text-[#fafafa]"
    >
      <h2 id="settings-title" className="m-0 text-[20px]">
        Settings
      </h2>
      <SettingsControls {...settings} />
    </section>
  );
}
