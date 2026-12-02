import React from 'react';

export function SettingsControls({
  appearance,
  notifications,
  onAppearanceChange,
  onNotificationsChange,
}) {
  return (
    <>
      <label>
        Appearance{' '}
        <select
          value={appearance}
          onChange={(event) => onAppearanceChange(event.target.value)}
        >
          <option value="system">System</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          role="switch"
          checked={notifications}
          onChange={(event) => onNotificationsChange(event.target.checked)}
        />{' '}
        Notifications
      </label>
    </>
  );
}
