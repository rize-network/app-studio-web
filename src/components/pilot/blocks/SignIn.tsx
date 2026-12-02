import React, { useState } from 'react';
import { Form, Text } from 'app-studio';
import { Alert } from '../alert';
import { Button } from '../button';
import { Card } from '../card';
import { TextField } from '../text-field';

export interface SignInProps {
  onSubmit: (credentials: {
    email: string;
    password: string;
  }) => void | Promise<void>;
}

export function SignIn({ onSubmit }: SignInProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<{
    message: string;
    attempt: number;
  } | null>(null);

  async function submit() {
    if (pending) return;
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || !password) {
      setError((previous) => ({
        message: 'Enter a valid email address and password.',
        attempt: (previous?.attempt ?? 0) + 1,
      }));
      return;
    }
    setPending(true);
    setError(null);
    try {
      await onSubmit({ email: address, password });
      setPassword('');
    } catch {
      setError({ message: 'Sign-in failed. Please try again.', attempt: 0 });
    } finally {
      setPending(false);
    }
  }

  return (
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
            void submit();
          }}
        >
          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={setEmail}
            isRequired
            isDisabled={pending}
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            isRequired
            isDisabled={pending}
          />
          {error && (
            <Alert key={error.attempt} variant="error" title={error.message} />
          )}
          <Button
            isLoading={pending}
            aria-busy={pending || undefined}
            type="submit"
            onClick={(event?: { preventDefault?: () => void }) => {
              event?.preventDefault?.();
              void submit();
            }}
          >
            Sign in
          </Button>
        </Form>
      </Card.Content>
    </Card>
  );
}
