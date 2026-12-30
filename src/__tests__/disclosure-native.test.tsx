import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { DisclosureView } from '../components/Disclosure/Disclosure/Disclosure.view.native';

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Animated: {
    Value: class {
      constructor(public val: number) {}
      setValue(v: number) {
        this.val = v;
      }
      interpolate() {
        return '0deg';
      }
    },
    timing: () => ({ start: () => {}, stop: () => {} }),
    View: ({ children }: any) => <div>{children}</div>,
  },
  Easing: { bezier: () => () => 0 },
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
    accessibilityRole,
    accessibilityState,
    disabled,
  }: any) => (
    <button
      type="button"
      role={accessibilityRole}
      aria-label={accessibilityLabel}
      aria-expanded={accessibilityState?.expanded}
      disabled={disabled}
      onClick={onPress}
    >
      {children}
    </button>
  ),
}));

vi.mock('app-studio', () => {
  const Box = ({ children }: any) => <div>{children}</div>;
  return {
    View: Box,
    Horizontal: Box,
    Text: ({ children }: any) => <span>{children}</span>,
  };
});

vi.mock('../components/Icon/FixedIcons', () => ({
  ChevronIcon: () => <span>chevron</span>,
}));

afterEach(cleanup);

test('native DisclosureView toggles expanded state and reveals content', () => {
  const onOpenChange = vi.fn();
  render(
    <DisclosureView trigger="More info" onOpenChange={onOpenChange}>
      <span>Native panel content</span>
    </DisclosureView>
  );

  const trigger = screen.getByRole('button', { name: 'More info' });
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByText('Native panel content')).toBeNull();

  fireEvent.click(trigger);
  expect(onOpenChange).toHaveBeenCalledWith(true);
  expect(trigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText('Native panel content')).toBeInTheDocument();
});
