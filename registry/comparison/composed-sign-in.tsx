import React from 'react';
import { Form, Text } from 'app-studio';
import { Alert } from '@app-studio/components/alert';
import { Button } from '@app-studio/components/button';
import { Card } from '@app-studio/components/card';
import { TextField } from '@app-studio/components/text-field';
import { DesignSystemProvider } from '@app-studio/components/theme';
import { useSignIn } from './useSignIn';

export function Screen({ mode, onSubmit }) {
  const form = useSignIn(onSubmit);
  return (
    <DesignSystemProvider mode={mode}>
      <Card>
        <Card.Header>
          <Text fontWeight="bold" color="theme-text">
            Sign in
          </Text>
        </Card.Header>
        <Card.Content>
          <Form
            display="flex"
            flexDirection="column"
            gap={12}
            noValidate
            onSubmit={(event: React.FormEvent) => {
              event.preventDefault();
              void form.submit();
            }}
          >
            <TextField
              label="Email"
              type="email"
              isRequired
              isDisabled={form.pending}
              value={form.email}
              onChange={form.setEmail}
            />
            <TextField
              label="Password"
              type="password"
              isRequired
              isDisabled={form.pending}
              value={form.password}
              onChange={form.setPassword}
            />
            {form.error && <Alert variant="error" title={form.error} />}
            <Button
              type="submit"
              isLoading={form.pending}
              aria-busy={form.pending || undefined}
              onClick={(event?: { preventDefault?: () => void }) => {
                event?.preventDefault?.();
                void form.submit();
              }}
            >
              Sign in
            </Button>
          </Form>
        </Card.Content>
      </Card>
    </DesignSystemProvider>
  );
}
