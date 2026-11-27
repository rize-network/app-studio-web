import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Select } from 'src/components/Form/Select/Select';

vi.mock(
  'src/components/Form/Select/Select/Select.view',
  () => import('src/components/Form/Select/Select/Select.view.native')
);
vi.mock('src/components/Icon/FixedIcons', () => ({
  ChevronIcon: () => null,
  CloseIcon: () => null,
}));
vi.mock('src/components/Input/FieldContent/FieldContent', () => ({
  FieldContent: ({
    children,
    onPress,
    accessibilityRole,
    accessibilityLabel,
    accessibilityState,
    accessibilityValue,
  }: any) => (
    <div
      role={accessibilityRole}
      aria-label={accessibilityLabel}
      aria-disabled={accessibilityState?.disabled}
      aria-expanded={accessibilityState?.expanded}
      data-value={accessibilityValue?.text}
      onClick={onPress}
    >
      {children}
    </div>
  ),
}));
vi.mock('src/components/ActionSheet/ActionSheet', () => ({
  ActionSheet: ({ isOpen, items }: any) =>
    isOpen && (
      <div role="dialog">
        {items.map((item: any) => (
          <button key={item.id} onClick={item.onPress}>
            {item.label}
          </button>
        ))}
      </div>
    ),
}));
vi.mock('app-studio', async (importOriginal) => {
  const engine = await importOriginal<typeof import('app-studio')>();
  const View = ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  );
  return {
    ...engine,
    View,
    Element: View,
    Horizontal: View,
    Vertical: View,
    Text: View,
  };
});

afterEach(cleanup);

const options = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

test('announces the native picker label, expanded state and selected option', () => {
  const onChange = vi.fn();
  render(
    <Select
      label="Appearance"
      options={options}
      defaultValue="light"
      onChange={onChange}
    />
  );
  const picker = screen.getByRole('combobox', {
    name: 'Appearance',
    expanded: false,
  });
  expect(picker).toHaveAttribute('data-value', 'Light');
  fireEvent.click(picker);
  expect(picker).toHaveAttribute('aria-expanded', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Dark' }));
  expect(picker).toHaveAttribute('aria-expanded', 'false');
  expect(picker).toHaveAttribute('data-value', 'Dark');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('dark');
});

test('uses an explicit accessible label and keeps the read-only picker closed', () => {
  render(
    <Select
      aria-label="Theme"
      label="Appearance"
      options={options}
      isReadOnly
    />
  );
  const picker = screen.getByRole('combobox', {
    name: 'Theme',
    expanded: false,
  });
  expect(picker).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(picker);
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
