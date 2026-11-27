import React, { useState } from 'react';
import { Modal } from 'react-native';
import { defaultConfig } from '@tamagui/config/v6';
import {
  Button,
  Input,
  Spinner,
  Switch,
  TamaguiProvider,
  Text,
  YStack,
  createTamagui,
} from 'tamagui';
import { Pilot } from './Pilot';

const config = createTamagui(defaultConfig);

function Provider({ mode, children }) {
  return (
    <TamaguiProvider config={config} defaultTheme={mode}>
      {children}
    </TamaguiProvider>
  );
}

function SignIn({ onSubmit }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    if (pending) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || !password) {
      setError('Enter a valid email address and password.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await onSubmit();
      setPassword('');
    } catch {
      setError('Sign-in failed. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <YStack
      gap="$3"
      padding="$4"
      backgroundColor="$background"
      borderWidth={1}
      borderColor="$borderColor"
    >
      <Text fontWeight="bold">Sign in</Text>
      <Text>Email</Text>
      <Input
        accessibilityLabel="Email"
        keyboardType="email-address"
        value={email}
        editable={!pending}
        onChangeText={setEmail}
      />
      <Text>Password</Text>
      <Input
        accessibilityLabel="Password"
        secureTextEntry
        value={password}
        editable={!pending}
        onChangeText={setPassword}
      />
      {error && (
        <Text accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Text>
      )}
      <Button
        disabled={pending}
        accessibilityRole="button"
        accessibilityState={{ busy: pending, disabled: pending }}
        onPress={submit}
        icon={pending ? Spinner : undefined}
      >
        Sign in
      </Button>
    </YStack>
  );
}

const options = ['System', 'Light', 'Dark'];

function SettingsPanel({
  appearance,
  onAppearanceChange,
  notifications,
  onNotificationsChange,
}) {
  const [open, setOpen] = useState(false);
  return (
    <YStack
      gap="$3"
      padding="$4"
      backgroundColor="$background"
      borderWidth={1}
      borderColor="$borderColor"
    >
      <Text fontWeight="bold">Settings</Text>
      <Text>Appearance</Text>
      <Button
        accessibilityLabel="Appearance"
        accessibilityRole="combobox"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
      >
        {options.find((value) => value.toLowerCase() === appearance)}
      </Button>
      <Modal
        visible={open}
        onRequestClose={() => setOpen(false)}
        animationType="slide"
        transparent
      >
        <YStack
          accessibilityViewIsModal
          flex={1}
          justifyContent="center"
          padding="$6"
          gap="$3"
          backgroundColor="$background"
        >
          <Text accessibilityRole="header">Appearance</Text>
          {options.map((option) => (
            <Button
              key={option}
              accessibilityState={{
                selected: option.toLowerCase() === appearance,
              }}
              onPress={() => {
                onAppearanceChange(option.toLowerCase());
                setOpen(false);
              }}
            >
              {option}
            </Button>
          ))}
          <Button onPress={() => setOpen(false)}>Cancel</Button>
        </YStack>
      </Modal>
      <Text>Notifications</Text>
      <Switch
        accessibilityLabel="Notifications"
        accessibilityRole="switch"
        accessibilityState={{ checked: notifications }}
        checked={notifications}
        onCheckedChange={onNotificationsChange}
      >
        <Switch.Thumb />
      </Switch>
    </YStack>
  );
}

export default function App() {
  return (
    <Pilot Provider={Provider} SignIn={SignIn} SettingsPanel={SettingsPanel} />
  );
}
