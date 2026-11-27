import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Checkbox } from 'src/components/Form/Checkbox/Checkbox';

vi.mock(
  'src/components/Form/Checkbox/Checkbox/Checkbox.view',
  () => import('src/components/Form/Checkbox/Checkbox/Checkbox.view.native')
);
vi.mock('src/components/Icon/FixedIcons', () => ({
  MinusIcon: () => null,
  TickIcon: () => null,
}));
vi.mock('app-studio', () => {
  const View = ({
    children,
    onPress,
    accessibilityRole,
    accessibilityLabel,
    accessibilityState,
  }: any) => (
    <div
      role={accessibilityRole}
      aria-label={accessibilityLabel}
      aria-checked={accessibilityState?.checked}
      aria-disabled={accessibilityState?.disabled}
      onClick={onPress}
    >
      {children}
    </div>
  );
  return {
    Center: View,
    Horizontal: View,
    Vertical: View,
    Text: View,
    Typography: { fontSizes: {} },
  };
});

afterEach(cleanup);

test('native checkbox announces and updates uncontrolled selection', () => {
  const onChange = vi.fn();
  render(
    <Checkbox label="Product updates" infoText="Optional" onChange={onChange} />
  );
  const checkbox = screen.getByRole('checkbox', { name: 'Product updates' });
  expect(checkbox).not.toHaveTextContent('Optional');
  expect(checkbox).not.toBeChecked();
  fireEvent.click(checkbox);
  expect(checkbox).toBeChecked();
  fireEvent.click(checkbox);
  expect(checkbox).not.toBeChecked();
  expect(onChange.mock.calls).toEqual([[true], [false]]);
});

test('native checkbox preserves controlled selection and reports mixed and disabled states', () => {
  const onValueChange = vi.fn();
  const { rerender } = render(
    <Checkbox
      label="Select all"
      isChecked={false}
      isIndeterminate
      onValueChange={onValueChange}
    />
  );
  const checkbox = screen.getByRole('checkbox', { name: 'Select all' });
  expect(checkbox).toBePartiallyChecked();
  fireEvent.click(checkbox);
  expect(onValueChange).toHaveBeenCalledExactlyOnceWith(true);
  expect(checkbox).toBePartiallyChecked();
  rerender(
    <Checkbox
      label="Select all"
      isChecked
      isDisabled
      onValueChange={onValueChange}
    />
  );
  expect(checkbox).toBeChecked();
  expect(checkbox).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(checkbox);
  expect(onValueChange).toHaveBeenCalledTimes(1);
});
