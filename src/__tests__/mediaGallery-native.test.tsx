import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { JustifiedMediaGridView } from '../components/JustifiedMediaGrid/JustifiedMediaGrid/JustifiedMediaGrid.view.native';
import { MediaLightboxView } from '../components/MediaLightbox/MediaLightbox/MediaLightbox.view.native';

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Image: ({ accessibilityLabel }: any) => <img alt={accessibilityLabel} />,
  Modal: ({ visible, children }: any) =>
    visible ? <div>{children}</div> : null,
  Pressable: ({
    children,
    onPress,
    accessibilityLabel,
    accessibilityRole,
    disabled,
  }: any) => (
    <button
      type="button"
      role={accessibilityRole}
      aria-label={accessibilityLabel}
      disabled={disabled}
      onClick={onPress}
    >
      {children}
    </button>
  ),
}));

vi.mock('app-studio', () => {
  const Box = ({
    children,
    accessibilityLabel,
    accessibilityLiveRegion,
  }: any) => (
    <div aria-label={accessibilityLabel} aria-live={accessibilityLiveRegion}>
      {children}
    </div>
  );
  return {
    View: Box,
    Horizontal: Box,
    Vertical: Box,
    SafeArea: Box,
    Text: ({ children }: any) => <span>{children}</span>,
  };
});

vi.mock('../components/Icon/FixedIcons', () => ({
  CloseIcon: () => <span>close</span>,
  ChevronIcon: () => <span>chevron</span>,
}));

afterEach(cleanup);

test('native JustifiedMediaGridView renders items and fires onItemPress', () => {
  const onItemPress = vi.fn();
  const items = [
    {
      id: '1',
      src: 'https://example.com/1.jpg',
      alt: 'Photo one',
      width: 1200,
      height: 800,
    },
    {
      id: '2',
      src: 'https://example.com/2.jpg',
      alt: 'Photo two',
      width: 800,
      height: 1200,
    },
  ];
  render(
    <JustifiedMediaGridView
      items={items}
      initialWidth={390}
      onItemPress={onItemPress}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Photo one' }));
  expect(onItemPress).toHaveBeenCalledWith(items[0], 0);
});

test('native MediaLightboxView navigates between items and closes', () => {
  const onClose = vi.fn();
  const items = [
    { id: '1', src: 'https://example.com/1.jpg', title: 'One', alt: 'One' },
    { id: '2', src: 'https://example.com/2.jpg', title: 'Two', alt: 'Two' },
  ];
  render(<MediaLightboxView isOpen items={items} onClose={onClose} />);

  expect(screen.getByText('1 / 2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Next media' }));
  expect(screen.getByText('2 / 2')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Close media preview' }));
  expect(onClose).toHaveBeenCalledOnce();
});
