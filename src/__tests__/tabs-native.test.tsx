import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  TabsContext,
  TabsList,
  TabsTrigger,
  TabsView,
} from '../components/Tabs/Tabs/Tabs.view.native';

// Map native accessibility props onto a host we can inspect in Vitest.
vi.mock('app-studio', () => {
  const View = ({
    children,
    onPress,
    accessibilityLabel,
    accessibilityRole,
    accessibilityState,
    display,
  }: any) => (
    <div
      role={accessibilityRole}
      aria-label={accessibilityLabel}
      aria-selected={accessibilityState?.selected}
      aria-disabled={accessibilityState?.disabled}
      onClick={onPress}
      style={{ display }}
    >
      {children}
    </div>
  );
  return {
    View,
    Vertical: View,
    Horizontal: View,
    Text: View,
    useTheme: () => ({ themeMode: 'light' }),
  };
});

afterEach(cleanup);

test('native data tabs expose selection, render labels and keep inactive panes hidden', () => {
  const onPress = vi.fn();
  const tabs = [
    { value: 'one', label: 'One', content: 'First pane' },
    { value: 'two', label: 'Two', content: 'Second pane' },
  ];
  const props = {
    id: 'tabs',
    tabs,
    handleTabClick: onPress,
    keepMounted: true,
  };
  const { rerender } = render(
    <TabsView {...props} activeTab={tabs[0]} aria-label="Sections" />
  );
  expect(screen.getByRole('tablist', { name: 'Sections' })).toBeVisible();
  expect(
    screen.getByRole('tab', { name: 'One', selected: true })
  ).toBeVisible();
  const second = screen.getByRole('tab', { name: 'Two', selected: false });
  expect(screen.getByText('Second pane')).not.toBeVisible();
  fireEvent.click(second);
  expect(onPress).toHaveBeenCalledExactlyOnceWith(tabs[1]);

  rerender(<TabsView {...props} activeTab={tabs[1]} aria-label="Sections" />);
  expect(second).toHaveAttribute('aria-selected', 'true');
  expect(screen.getByText('First pane')).not.toBeVisible();
  expect(screen.getByText('Second pane')).toBeVisible();
});

test('native compound triggers expose disabled state and prevent activation', () => {
  const setActiveValue = vi.fn();
  render(
    <TabsContext.Provider
      value={{ id: 'tabs', activeValue: 'one', setActiveValue }}
    >
      <TabsList>
        <TabsTrigger value="one">One</TabsTrigger>
        <TabsTrigger value="two" disabled>
          Two
        </TabsTrigger>
        <TabsTrigger value="three">Three</TabsTrigger>
      </TabsList>
    </TabsContext.Provider>
  );
  const disabled = screen.getByRole('tab', { name: 'Two' });
  expect(disabled).toHaveAttribute('aria-disabled', 'true');
  fireEvent.click(disabled);
  expect(setActiveValue).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('tab', { name: 'Three' }));
  expect(setActiveValue).toHaveBeenCalledExactlyOnceWith('three');
});
