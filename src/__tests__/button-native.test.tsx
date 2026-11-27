import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import ButtonView from 'src/components/Button/Button/Button.view.native';

vi.mock('react-native', () => ({ Linking: { openURL: vi.fn() } }));
vi.mock('src/components/Loader/Loader', () => ({ Loader: () => null }));
vi.mock('src/design-system/theme', () => ({
  useDesignSystem: () => ({}),
}));

vi.mock('app-studio', () => {
  const Layout = ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  );
  const Element = React.forwardRef<
    HTMLDivElement,
    {
      accessibilityRole?: string;
      accessibilityLabel?: string;
      accessibilityState?: { busy?: boolean; disabled?: boolean };
      children?: React.ReactNode;
      disabled?: boolean;
      onPress?: () => void;
    }
  >(
    (
      {
        accessibilityRole,
        accessibilityLabel,
        accessibilityState,
        children,
        disabled,
        onPress,
      },
      ref
    ) => (
      <div
        ref={ref}
        role={accessibilityRole}
        aria-label={accessibilityLabel}
        aria-busy={accessibilityState?.busy}
        aria-disabled={accessibilityState?.disabled}
        data-pressable={Boolean(onPress)}
        onClick={disabled ? undefined : onPress}
      >
        {children}
      </div>
    )
  );
  return {
    Element,
    Horizontal: Layout,
    Vertical: Layout,
    View: Layout,
    Text: Layout,
  };
});

afterEach(cleanup);

test('native button keeps its name and pressable host while loading', () => {
  const activate = vi.fn();
  const { rerender } = render(
    <ButtonView onClick={activate}>Sign in</ButtonView>
  );
  const button = screen.getByRole('button', { name: 'Sign in' });
  fireEvent.click(button);
  expect(activate).toHaveBeenCalledTimes(1);

  rerender(
    <ButtonView onClick={activate} isLoading>
      Sign in
    </ButtonView>
  );
  expect(screen.getByRole('button', { name: 'Sign in' })).toBe(button);
  expect(button).toHaveAttribute('data-pressable', 'true');
  expect(button).toHaveAttribute('aria-busy', 'true');
  expect(button).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(button);
  expect(activate).toHaveBeenCalledTimes(1);
});
