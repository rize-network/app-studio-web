import React from 'react';
import { Text, Vertical } from 'app-studio';
import { Card } from '../card';
import { Select } from '../select';
import { Switch } from '../switch';

const appearances = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export interface SettingsPanelProps {
  appearance: string;
  notifications: boolean;
  onAppearanceChange: (appearance: string) => void;
  onNotificationsChange: (enabled: boolean) => void;
  reminders?: {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
  };
}

export function SettingsPanel({
  appearance,
  notifications,
  onAppearanceChange,
  onNotificationsChange,
  reminders,
}: SettingsPanelProps) {
  return (
    <Card>
      <Card.Header>
        <Text fontWeight="bold" color="theme-text">
          Settings
        </Text>
      </Card.Header>
      <Card.Content>
        <Vertical gap={12}>
          <Select
            label="Appearance"
            options={appearances}
            value={appearance}
            onChange={onAppearanceChange}
          />
          <Switch
            label="Notifications"
            isChecked={notifications}
            onChange={onNotificationsChange}
          />
          {reminders && (
            <Switch
              label="Reminders"
              isChecked={reminders.enabled}
              onChange={reminders.onChange}
            />
          )}
        </Vertical>
      </Card.Content>
    </Card>
  );
}
