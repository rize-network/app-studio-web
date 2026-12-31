import React, { useState } from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { vi } from 'vitest';
import { Responsive, ResponsiveProvider, ThemeProvider } from 'app-studio';
import { StudioNotice } from '../components/StudioNotice/StudioNotice';
import { WorkspaceShell } from '../components/WorkspaceShell/WorkspaceShell';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function StatefulStage() {
  const [count, setCount] = useState(0);
  return (
    <button type="button" onClick={() => setCount((c) => c + 1)}>
      Stage count: {count}
    </button>
  );
}

test('WorkspaceShell renders topbar slots, single-DOM desktop rail, light-paper stage, pointer-pass-through floatingBar, and preserves stage state on dock toggle', () => {
  const onStop = vi.fn();
  const onThemeToggle = vi.fn();
  const onUtility = vi.fn();
  const onQuick = vi.fn();
  const onSelectRail = vi.fn();

  function Harness() {
    const [dockOpen, setDockOpen] = useState(true);
    return (
      <ThemeProvider mode="dark">
        <ResponsiveProvider>
          <Responsive forceBreakpoint="lg">
            <WorkspaceShell
              topbar={{
                height: 'lg',
                switcher: <span>Studio Alpha</span>,
                quickItems: [
                  { id: 'new', label: 'New asset', onClick: onQuick },
                ],
                quickItemsLabel: 'Quick menu',
                center: <span>Canvas Tools</span>,
                status: {
                  label: 'Rendering…',
                  isRunning: true,
                  onStop,
                  stopLabel: 'Stop run',
                },
                themeSwitch: {
                  mode: 'dark',
                  onToggle: onThemeToggle,
                  label: 'Switch theme',
                },
                utilities: [
                  {
                    id: 'share',
                    label: 'Share project',
                    icon: <span>S</span>,
                    onClick: onUtility,
                  },
                ],
                dockToggleLabel: 'Toggle inspector',
              }}
              rail={{
                activeId: 'canvas',
                onSelect: onSelectRail,
                label: 'Primary sections',
                items: [
                  { id: 'canvas', label: 'Canvas', icon: <span>C</span> },
                  { id: 'media', label: 'Media', icon: <span>M</span> },
                ],
              }}
              stage={{
                surfaceTone: 'light-paper',
                label: 'Work stage',
                content: <StatefulStage />,
              }}
              dock={{
                title: 'Inspector',
                isOpen: dockOpen,
                onOpenChange: setDockOpen,
                content: <div>Dock body</div>,
              }}
              floatingBar={<div>Prompt composer</div>}
            />
          </Responsive>
        </ResponsiveProvider>
      </ThemeProvider>
    );
  }

  const { container } = render(<Harness />);

  const header = container.querySelector('[data-workspace-topbar]');
  expect(header).toHaveStyle({ height: '60px' });
  expect(screen.getByText('Studio Alpha')).toBeInTheDocument();
  expect(screen.getByText('Canvas Tools')).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('Rendering…');

  fireEvent.click(screen.getByRole('button', { name: 'Stop run' }));
  expect(onStop).toHaveBeenCalledOnce();

  fireEvent.click(screen.getByRole('button', { name: 'Switch theme' }));
  expect(onThemeToggle).toHaveBeenCalledOnce();

  fireEvent.click(screen.getByRole('button', { name: 'Share project' }));
  expect(onUtility).toHaveBeenCalledOnce();

  // Desktop rail mounts once inside <nav>, zero DOM cloning.
  const nav = screen.getByRole('navigation', { name: 'Primary sections' });
  expect(nav).toBeInTheDocument();
  expect(screen.getAllByRole('listitem', { name: 'Canvas' })).toHaveLength(1);
  expect(screen.getByRole('listitem', { name: 'Canvas' })).toHaveAttribute(
    'aria-current',
    'page'
  );
  expect(screen.getByRole('listitem', { name: 'Canvas' })).toHaveStyle({
    minWidth: '44px',
    minHeight: '44px',
  });
  fireEvent.click(screen.getByRole('listitem', { name: 'Media' }));
  expect(onSelectRail).toHaveBeenCalledWith('media');

  // Light-paper isolation inside dark shell.
  const stage = container.querySelector('[data-workspace-stage]');
  expect(stage).toHaveAttribute('data-surface-tone', 'light-paper');
  expect(stage).toHaveStyle({
    backgroundColor: 'rgb(255, 255, 255)',
    color: 'rgb(17, 24, 39)',
    colorScheme: 'light',
  });

  // Floating bar outer layer passes pointer events through.
  const floatingBar = container.querySelector('[data-workspace-floating-bar]');
  expect(floatingBar).toHaveStyle({ pointerEvents: 'none' });
  expect(floatingBar?.firstElementChild).toHaveStyle({ pointerEvents: 'auto' });

  // Stage state survives dock collapse/expand.
  const counterButton = screen.getByRole('button', { name: 'Stage count: 0' });
  fireEvent.click(counterButton);
  expect(
    screen.getByRole('button', { name: 'Stage count: 1' })
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Toggle inspector' }));
  expect(screen.queryByText('Dock body')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Stage count: 1' })
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Toggle inspector' }));
  expect(screen.getByText('Dock body')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Stage count: 1' })
  ).toBeInTheDocument();
});

test('WorkspaceShell moves single rail section list into mobile Drawer and dock into mobile sheet without cloning DOM', () => {
  render(
    <ThemeProvider>
      <ResponsiveProvider>
        <Responsive responsiveMode="mobile">
          <WorkspaceShell
            topbar={{
              mobileMenuLabel: 'Open sections',
              dockToggleLabel: 'Open inspector',
            }}
            rail={{
              activeId: 'canvas',
              label: 'Sections',
              items: [
                { id: 'canvas', label: 'Canvas', icon: <span>C</span> },
                { id: 'media', label: 'Media', icon: <span>M</span> },
              ],
            }}
            stage={{ content: <div>Mobile stage</div> }}
            dock={{
              title: 'Mobile Inspector',
              defaultOpen: false,
              content: <div>Inspector controls</div>,
            }}
          />
        </Responsive>
      </ResponsiveProvider>
    </ThemeProvider>
  );

  // Desktop nav is unmounted on mobile.
  expect(screen.queryByRole('navigation', { name: 'Sections' })).toBeNull();

  // Open mobile rail drawer and confirm single DOM instance.
  fireEvent.click(screen.getByRole('button', { name: 'Open sections' }));
  expect(screen.getByRole('dialog', { name: 'Sections' })).toBeInTheDocument();
  expect(screen.getAllByRole('listitem', { name: 'Canvas' })).toHaveLength(1);

  // Selecting an item closes the mobile rail drawer.
  fireEvent.click(screen.getByRole('listitem', { name: 'Media' }));
  expect(screen.queryByRole('dialog', { name: 'Sections' })).toBeNull();

  // Mobile dock opens as sheet dialog.
  fireEvent.click(screen.getByRole('button', { name: 'Open inspector' }));
  expect(
    screen.getByRole('dialog', { name: 'Mobile Inspector' })
  ).toBeInTheDocument();
  expect(screen.getByText('Inspector controls')).toBeInTheDocument();
});

test('StudioNotice handles primary/secondary actions, error alert semantics, auto-dismiss, and hover/focus pause', () => {
  vi.useFakeTimers();
  const onUndo = vi.fn();
  const onDetails = vi.fn();
  const onDismiss = vi.fn();

  const { rerender } = render(
    <ThemeProvider>
      <StudioNotice
        isOpen
        message="Layer deleted"
        primaryAction={{ label: 'Undo', onClick: onUndo }}
        secondaryAction={{ label: 'Details', onClick: onDetails }}
        duration={3000}
        onDismiss={onDismiss}
        disableMotion
      />
    </ThemeProvider>
  );

  const notice = screen.getByRole('status');
  expect(notice).toHaveAttribute('aria-live', 'polite');

  fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Details' }));
  expect(onUndo).toHaveBeenCalledOnce();
  expect(onDetails).toHaveBeenCalledOnce();

  // Hover pauses timer.
  fireEvent.mouseEnter(notice);
  act(() => {
    vi.advanceTimersByTime(5000);
  });
  expect(onDismiss).not.toHaveBeenCalled();

  // Leaving resumes timer.
  fireEvent.mouseLeave(notice);
  act(() => {
    vi.advanceTimersByTime(2999);
  });
  expect(onDismiss).not.toHaveBeenCalled();
  act(() => {
    vi.advanceTimersByTime(1);
  });
  expect(onDismiss).toHaveBeenCalledOnce();

  // Error tone uses assertive role="alert".
  rerender(
    <ThemeProvider>
      <StudioNotice
        isOpen
        tone="error"
        message="Save failed"
        duration={null}
        disableMotion
      />
    </ThemeProvider>
  );
  expect(screen.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
});
