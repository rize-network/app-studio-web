import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsPanel } from 'src/components/pilot/settings-panel';
import { SignIn } from 'src/components/pilot/sign-in';

afterEach(cleanup);

test('sign-in validates input, disables duplicate submits and reports a rejected callback', async () => {
  let reject: (reason?: unknown) => void;
  const onSubmit = vi.fn(
    () =>
      new Promise<void>((_, fail) => {
        reject = fail;
      })
  );
  const user = userEvent.setup();
  render(<SignIn onSubmit={onSubmit} />);
  const submit = screen.getByRole('button', { name: 'Sign in' });
  const validationMessage = 'Enter a valid email address and password.';
  await user.click(submit);
  const firstError = screen.getByRole('alert');
  expect(firstError).toHaveTextContent(validationMessage);
  expect(submit).toHaveFocus();

  await user.click(submit);
  const repeatedError = screen.getByRole('alert');
  expect(repeatedError).toHaveTextContent(validationMessage);
  // Each alert mount triggers the native announcement, even for identical text.
  expect(repeatedError).not.toBe(firstError);
  expect(submit).toHaveFocus();
  expect(onSubmit).not.toHaveBeenCalled();

  fireEvent.change(screen.getByRole('textbox', { name: 'Email' }), {
    target: { value: 'demo@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Password'), {
    target: { value: 'example-only' },
  });
  await user.click(submit);
  expect(submit).toBeDisabled();
  await user.click(submit);
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
    email: 'demo@example.com',
    password: 'example-only',
  });
  reject!(new Error('Demo failure'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Sign-in failed');
  expect(submit).toBeEnabled();
});

test('settings exposes the current values and reports changes to the owner', async () => {
  const onNotificationsChange = vi.fn();
  const onAppearanceChange = vi.fn();
  const user = userEvent.setup();
  render(
    <SettingsPanel
      appearance="light"
      notifications={false}
      onAppearanceChange={onAppearanceChange}
      onNotificationsChange={onNotificationsChange}
    />
  );
  expect(screen.queryByRole('switch', { name: 'Reminders' })).toBeNull();
  await user.click(screen.getByRole('switch', { name: 'Notifications' }));
  expect(onNotificationsChange).toHaveBeenCalledExactlyOnceWith(true);
  await user.click(screen.getByRole('combobox', { name: 'Appearance' }));
  await user.click(await screen.findByRole('option', { name: 'Dark' }));
  expect(onAppearanceChange).toHaveBeenCalledExactlyOnceWith('dark');
});
