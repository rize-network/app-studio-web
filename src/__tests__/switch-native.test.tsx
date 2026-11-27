import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import SwitchView from 'src/components/Form/Switch/Switch/Switch.view.native';

vi.mock('react-native', () => ({
  Switch: ({
    accessibilityLabel,
    value,
    disabled,
    onValueChange,
  }: {
    accessibilityLabel?: string;
    value: boolean;
    disabled: boolean;
    onValueChange: (value: boolean) => void;
  }) => (
    <input
      type="checkbox"
      role="switch"
      aria-label={accessibilityLabel}
      checked={value}
      disabled={disabled}
      onChange={(event) => onValueChange(event.target.checked)}
    />
  ),
}));

vi.mock('app-studio', () => {
  const Layout = ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  );
  return {
    Horizontal: Layout,
    Text: Layout,
    View: Layout,
    useTheme: () => ({ getColor: (color: string) => color }),
  };
});

afterEach(cleanup);

test('the native switch uses the visible label as its accessible name', () => {
  const hover = { isHovered: false, setIsHovered: vi.fn() };
  const { rerender } = render(<SwitchView {...hover} label="Notifications" />);
  expect(
    screen.getByRole('switch', { name: 'Notifications' })
  ).toBeInTheDocument();

  rerender(
    <SwitchView
      {...hover}
      label="Notifications"
      aria-label="Notification preferences"
    />
  );
  expect(
    screen.getByRole('switch', { name: 'Notification preferences' })
  ).toBeInTheDocument();

  rerender(
    <SwitchView
      {...hover}
      label="Notifications"
      aria-label="Notification preferences"
      accessibilityLabel="Push alerts"
    />
  );
  expect(
    screen.getByRole('switch', { name: 'Push alerts' })
  ).toBeInTheDocument();
});
