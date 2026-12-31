import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { StudioNoticeView } from '../components/StudioNotice/StudioNotice/StudioNotice.view.native';
import { WorkspaceShellView } from '../components/WorkspaceShell/WorkspaceShell/WorkspaceShell.view.native';

vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  Animated: {
    Value: class {
      constructor(public val: number) {}
      setValue(v: number) {
        this.val = v;
      }
      interpolate() {
        return 0;
      }
    },
    timing: () => ({ start: () => {}, stop: () => {} }),
    View: ({ children }: any) => <div>{children}</div>,
  },
  Easing: { bezier: () => () => 0 },
  Dimensions: { get: () => ({ width: 390, height: 844 }) },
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
    Text: ({ children }: any) => <span>{children}</span>,
    ThemeProvider: ({ children }: any) => <div>{children}</div>,
    useResponsive: () => ({ screen: 'sm', currentWidth: 390 }),
    useTheme: () => ({
      themeMode: 'light',
      getColor: (c: string) => c,
    }),
  };
});

vi.mock('../components/Icon/Icon', () => ({
  MenuIcon: () => <span>menu</span>,
  MoonIcon: () => <span>moon</span>,
  PanelIcon: () => <span>panel</span>,
  StopIcon: () => <span>stop</span>,
  CloseIcon: () => <span>close</span>,
}));

vi.mock('../components/Icon/FixedIcons', () => ({
  CloseIcon: () => <span>close</span>,
}));

vi.mock('../components/Drawer/Drawer/Drawer.view', () => ({
  DrawerOverlay: ({ isOpen, children }: any) =>
    isOpen ? <div>{children}</div> : null,
  DrawerContainer: ({ children }: any) => <div>{children}</div>,
  DrawerHeader: ({ children }: any) => <div>{children}</div>,
  DrawerBody: ({ children }: any) => <div>{children}</div>,
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

test('native StudioNoticeView fires primary, secondary, and dismiss actions', () => {
  const onUndo = vi.fn();
  const onDetails = vi.fn();
  const onDismiss = vi.fn();
  render(
    <StudioNoticeView
      isOpen
      message="Clip deleted"
      primaryAction={{ label: 'Undo', onClick: onUndo }}
      secondaryAction={{ label: 'Info', onClick: onDetails }}
      onDismiss={onDismiss}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Info' }));
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss notice' }));
  expect(onUndo).toHaveBeenCalledOnce();
  expect(onDetails).toHaveBeenCalledOnce();
  expect(onDismiss).toHaveBeenCalledOnce();
});

test('native WorkspaceShellView opens mobile rail drawer and triggers section selection', () => {
  const onSelect = vi.fn();
  render(
    <WorkspaceShellView
      topbar={{ mobileMenuLabel: 'Menu' }}
      rail={{
        activeId: 'canvas',
        onSelect,
        label: 'Sections',
        items: [
          { id: 'canvas', label: 'Canvas', icon: <span>C</span> },
          { id: 'audio', label: 'Audio', icon: <span>A</span> },
        ],
      }}
      stage={{ surfaceTone: 'light-paper', content: <span>Stage</span> }}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(screen.getAllByRole('button', { name: 'Audio' })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: 'Audio' }));
  expect(onSelect).toHaveBeenCalledWith('audio');
});
