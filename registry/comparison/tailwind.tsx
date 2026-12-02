import React from 'react';
import { CircleAlert, LoaderCircle } from 'lucide-react';
import { Alert, AlertTitle } from './shadcn/alert';
import { Button } from './shadcn/button';
import { Card, CardContent, CardHeader, CardTitle } from './shadcn/card';
import { Input } from './shadcn/input';
import { useSignIn } from './useSignIn';
import './tailwind-sign-in.css';

export function Screen({ onSubmit }) {
  const form = useSignIn(onSubmit);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void form.submit();
          }}
        >
          <label>
            Email
            <Input
              type="email"
              required
              disabled={form.pending}
              value={form.email}
              onChange={(event) => form.setEmail(event.target.value)}
            />
          </label>
          <label>
            Password
            <Input
              type="password"
              required
              disabled={form.pending}
              value={form.password}
              onChange={(event) => form.setPassword(event.target.value)}
            />
          </label>
          {form.error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>{form.error}</AlertTitle>
            </Alert>
          )}
          <Button
            type="submit"
            disabled={form.pending}
            aria-busy={form.pending}
          >
            {form.pending && <LoaderCircle className="animate-spin" />}Sign in
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
