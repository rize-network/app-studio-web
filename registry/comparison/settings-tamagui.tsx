import React from 'react';
import { defaultConfig } from '@tamagui/config/v6';
import {
  Select,
  Switch,
  TamaguiProvider,
  Text,
  YStack,
  createTamagui,
} from 'tamagui';

const config = createTamagui(defaultConfig);
const options = ['System', 'Light', 'Dark'];

export function Screen({
  mode,
  appearance,
  onAppearanceChange,
  notifications,
  onNotificationsChange,
}) {
  return (
    <TamaguiProvider config={config} defaultTheme={mode}>
      <YStack
        gap="$3"
        padding="$4"
        backgroundColor="$background"
        borderColor="$borderColor"
        borderWidth={1}
        borderRadius="$4"
      >
        <Text fontWeight="bold">Settings</Text>
        <Text>Appearance</Text>
        <Select value={appearance} onValueChange={onAppearanceChange}>
          <Select.Trigger aria-label="Appearance">
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            <Select.Viewport>
              <Select.Group>
                {options.map((option, index) => (
                  <Select.Item
                    key={option}
                    index={index}
                    value={option.toLowerCase()}
                  >
                    <Select.ItemText>{option}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Group>
            </Select.Viewport>
          </Select.Content>
        </Select>
        <label htmlFor="notifications">Notifications</label>
        <Switch
          id="notifications"
          aria-label="Notifications"
          checked={notifications}
          onCheckedChange={onNotificationsChange}
        >
          <Switch.Thumb />
        </Switch>
      </YStack>
    </TamaguiProvider>
  );
}
