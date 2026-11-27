import React from 'react';
import { defaultConfig } from '@tamagui/config/v6';
import {
  Button,
  Input,
  Spinner,
  TamaguiProvider,
  Text,
  YStack,
  createTamagui,
} from 'tamagui';
import { useSignIn } from './useSignIn';

const config = createTamagui(defaultConfig);

export function Screen({ mode, onSubmit }) {
  const form = useSignIn(onSubmit);
  return (
    <TamaguiProvider config={config} defaultTheme={mode}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void form.submit();
        }}
      >
        <YStack
          gap="$3"
          padding="$4"
          backgroundColor="$background"
          borderColor="$borderColor"
          borderWidth={1}
          borderRadius="$4"
        >
          <Text fontWeight="bold">Sign in</Text>
          <label htmlFor="benchmark-email">Email</label>
          <Input
            id="benchmark-email"
            type="email"
            required
            disabled={form.pending}
            value={form.email}
            onChangeText={form.setEmail}
          />
          <label htmlFor="benchmark-password">Password</label>
          <Input
            id="benchmark-password"
            type="password"
            required
            disabled={form.pending}
            value={form.password}
            onChangeText={form.setPassword}
          />
          {form.error && (
            <Text role="alert" color="$red10">
              {form.error}
            </Text>
          )}
          <Button
            disabled={form.pending}
            aria-busy={form.pending}
            type="submit"
            icon={form.pending ? Spinner : undefined}
          >
            Sign in
          </Button>
        </YStack>
      </form>
    </TamaguiProvider>
  );
}
