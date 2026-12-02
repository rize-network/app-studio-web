import React from 'react';
import { Text, Vertical } from 'app-studio';
import { Card } from '@app-studio/components/card';
import { Select } from '@app-studio/components/select';
import { Switch } from '@app-studio/components/switch';
import { DesignSystemProvider } from '@app-studio/components/theme';

const appearances = [
  { label: 'System', value: 'system' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export function Screen({
  mode,
  appearance,
  notifications,
  onAppearanceChange,
  onNotificationsChange,
}) {
  return (
    <DesignSystemProvider mode={mode}>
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
          </Vertical>
        </Card.Content>
      </Card>
    </DesignSystemProvider>
  );
}
