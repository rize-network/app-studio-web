import React from 'react';
import { Selector } from 'src/components/Form/Selector/Selector';
import { IconPicker } from 'src/components/IconPicker/IconPicker';
import { Menubar } from 'src/components/Menubar/Menubar';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MotionProvider, useMotion } from 'app-studio';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  Accordion,
  Checkbox,
  DesignSystemProvider,
  Drawer,
  Loader,
  Modal,
  StatusIndicator,
  Switch,
  Tabs,
  ToggleGroup,
  Title,
  Toast,
} from 'src/components';
import { useToastStore } from 'src/components/Toast/Toast/Toast.store';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  act(() => {
    useToastStore.setState({ toasts: [] });
  });
});

function ReducedMotionWrapper({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider motion={{ reducedMotion: 'always' }}>
      <DesignSystemProvider>{children}</DesignSystemProvider>
    </MotionProvider>
  );
}

describe('DesignSystemProvider motion tokens & MotionProvider inheritance', () => {
  it('exposes unified fast/base/slow tokens and inherits outer reducedMotion="always"', () => {
    const captured: {
      fast?: number;
      base?: number;
      slow?: number;
      reduced?: boolean;
    } = {};

    function Inspector() {
      const motion = useMotion();
      captured.fast = motion.tokens.duration.fast;
      captured.base = motion.tokens.duration.base;
      captured.slow = motion.tokens.duration.slow;
      captured.reduced = motion.reduced;
      return <div data-testid="inspector">{String(motion.reduced)}</div>;
    }

    render(
      <ReducedMotionWrapper>
        <Inspector />
      </ReducedMotionWrapper>
    );

    expect(captured.fast).toBe(150);
    expect(captured.base).toBe(240);
    expect(captured.slow).toBe(360);
    expect(captured.reduced).toBe(true);
    expect(screen.getByTestId('inspector')).toHaveTextContent('true');
  });
});

describe('Modal motion & reducedMotion behavior', () => {
  it('opens and closes cleanly and unmounts immediately with zero exit timers under reducedMotion="always"', () => {
    vi.useFakeTimers();

    const { rerender } = render(
      <ReducedMotionWrapper>
        <Modal.Overlay isOpen={true} onClose={() => {}}>
          <Modal.Container>
            <Modal.Header>Confirm Action</Modal.Header>
            <Modal.Body>Modal body content</Modal.Body>
          </Modal.Container>
        </Modal.Overlay>
      </ReducedMotionWrapper>
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('data-state', 'open');
    expect(screen.getByText('Modal body content')).toBeInTheDocument();

    // Flush JSDOM's internal 0ms `selectionchange` queued by `dialog.focus()`.
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(vi.getTimerCount()).toBe(0);

    rerender(
      <ReducedMotionWrapper>
        <Modal.Overlay isOpen={false} onClose={() => {}}>
          <Modal.Container>
            <Modal.Header>Confirm Action</Modal.Header>
            <Modal.Body>Modal body content</Modal.Body>
          </Modal.Container>
        </Modal.Overlay>
      </ReducedMotionWrapper>
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Modal body content')).not.toBeInTheDocument();
    // No animation exit timer is scheduled on close under reducedMotion="always".
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('supports per-component disableMotion prop', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <Modal.Overlay isOpen={true} onClose={() => {}} disableMotion>
        <Modal.Container>
          <Modal.Body>Instant modal</Modal.Body>
        </Modal.Container>
      </Modal.Overlay>
    );

    expect(screen.getByText('Instant modal')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(vi.getTimerCount()).toBe(0);

    rerender(
      <Modal.Overlay isOpen={false} onClose={() => {}} disableMotion>
        <Modal.Container>
          <Modal.Body>Instant modal</Modal.Body>
        </Modal.Container>
      </Modal.Overlay>
    );

    expect(screen.queryByText('Instant modal')).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(0);
    });
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Drawer motion & reducedMotion behavior', () => {
  it.each(['left', 'right', 'top', 'bottom'] as const)(
    'opens and closes cleanly for placement="%s" under reducedMotion="always" with zero timers',
    (placement) => {
      vi.useFakeTimers();

      const { rerender } = render(
        <ReducedMotionWrapper>
          <Drawer isOpen={true} onClose={() => {}} placement={placement}>
            <div>Drawer {placement}</div>
          </Drawer>
        </ReducedMotionWrapper>
      );

      expect(screen.getByTestId('drawer-overlay')).toHaveAttribute(
        'data-state',
        'open'
      );
      expect(screen.getByText(`Drawer ${placement}`)).toBeInTheDocument();

      rerender(
        <ReducedMotionWrapper>
          <Drawer isOpen={false} onClose={() => {}} placement={placement}>
            <div>Drawer {placement}</div>
          </Drawer>
        </ReducedMotionWrapper>
      );

      expect(screen.queryByTestId('drawer-overlay')).not.toBeInTheDocument();
      expect(screen.queryByText(`Drawer ${placement}`)).not.toBeInTheDocument();
      expect(vi.getTimerCount()).toBe(0);
    }
  );
});

describe('Tabs SharedLayout active indicator & reducedMotion behavior', () => {
  it.each(['segmented', 'underline'] as const)(
    'moves the SharedLayout active indicator for variant="%s" and updates selection cleanly',
    (variant) => {
      const { container } = render(
        <DesignSystemProvider>
          <Tabs defaultValue="one" variant={variant}>
            <Tabs.List aria-label="Sections">
              <Tabs.Trigger value="one">One</Tabs.Trigger>
              <Tabs.Trigger value="two">Two</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="one">First panel</Tabs.Content>
            <Tabs.Content value="two">Second panel</Tabs.Content>
          </Tabs>
        </DesignSystemProvider>
      );

      const tabOne = screen.getByRole('tab', { name: 'One' });
      const tabTwo = screen.getByRole('tab', { name: 'Two' });
      expect(tabOne).toHaveAttribute('aria-selected', 'true');
      expect(
        tabOne.querySelector(`[data-tabs-indicator="${variant}"]`)
      ).toBeInTheDocument();
      expect(
        tabTwo.querySelector(`[data-tabs-indicator="${variant}"]`)
      ).not.toBeInTheDocument();
      expect(screen.getByText('First panel')).toBeInTheDocument();

      fireEvent.click(tabTwo);

      expect(tabTwo).toHaveAttribute('aria-selected', 'true');
      expect(tabOne).toHaveAttribute('aria-selected', 'false');
      expect(
        tabTwo.querySelector(`[data-tabs-indicator="${variant}"]`)
      ).toBeInTheDocument();
      expect(
        container.querySelectorAll(`[data-tabs-indicator="${variant}"]`)
      ).toHaveLength(1);
      expect(screen.getByText('Second panel')).toBeInTheDocument();
    }
  );

  it('switches immediately under reducedMotion="always" with zero pending timers', () => {
    vi.useFakeTimers();

    render(
      <ReducedMotionWrapper>
        <Tabs defaultValue="a" variant="segmented">
          <Tabs.List aria-label="Views">
            <Tabs.Trigger value="a">Alpha</Tabs.Trigger>
            <Tabs.Trigger value="b">Beta</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="a">Alpha view</Tabs.Content>
          <Tabs.Content value="b">Beta view</Tabs.Content>
        </Tabs>
      </ReducedMotionWrapper>
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Beta' }));
    expect(screen.getByText('Beta view')).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Toast Presence & reducedMotion behavior', () => {
  it('renders and dismisses toasts immediately under reducedMotion="always" with zero timers', async () => {
    vi.useFakeTimers();

    render(
      <ReducedMotionWrapper>
        <Toast.Container position="bottom-right" />
      </ReducedMotionWrapper>
    );

    let toastId = '';
    act(() => {
      toastId = Toast.success('Saved', 'Changes persisted', { duration: 0 });
    });

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Saved')).toBeInTheDocument();

    await act(async () => {
      Toast.remove(toastId);
    });

    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(useToastStore.getState().toasts).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('unmounts standalone Toast cleanly when isVisible becomes false', () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <ReducedMotionWrapper>
        <Toast
          variant="error"
          title="Network error"
          onClose={() => {}}
          isVisible={true}
          position="top-right"
        />
      </ReducedMotionWrapper>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();

    rerender(
      <ReducedMotionWrapper>
        <Toast
          variant="error"
          title="Network error"
          onClose={() => {}}
          isVisible={false}
          position="top-right"
        />
      </ReducedMotionWrapper>
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Switch GPU thumb glide & reducedMotion behavior', () => {
  it('toggles data-state and GPU translate3d transform cleanly', () => {
    const { container } = render(
      <DesignSystemProvider>
        <Switch label="Notifications" />
      </DesignSystemProvider>
    );

    const input = screen.getByRole('switch', { name: 'Notifications' });
    const thumb = container.querySelector('[data-switch-thumb]') as HTMLElement;
    expect(thumb).toBeInTheDocument();
    expect(thumb).toHaveAttribute('data-state', 'unchecked');
    expect(thumb.style.transform).toContain('translate3d(0px');

    fireEvent.click(input);

    expect(thumb).toHaveAttribute('data-state', 'checked');
    expect(thumb.style.transform).not.toContain('translate3d(0px');
    expect(thumb.style.transform).toContain('translate3d(');
  });

  it('disables thumb transition under reducedMotion="always" while reaching final position immediately', () => {
    const { container } = render(
      <ReducedMotionWrapper>
        <Switch label="Dark mode" isChecked={true} />
      </ReducedMotionWrapper>
    );

    const thumb = container.querySelector('[data-switch-thumb]') as HTMLElement;
    expect(thumb).toHaveAttribute('data-state', 'checked');
    expect(thumb.style.transition).toBe('');
    expect(thumb.style.transform).toContain('translate3d(');
  });
});

describe('Checkbox Draw checkmark & reducedMotion behavior', () => {
  it('draws SVG checkmark when checked and updates data-state', () => {
    const { container } = render(
      <DesignSystemProvider>
        <Checkbox label="Accept terms" />
      </DesignSystemProvider>
    );

    const input = screen.getByRole('checkbox', { name: 'Accept terms' });
    const box = container.querySelector('[data-checkbox-box]') as HTMLElement;
    expect(box).toHaveAttribute('data-state', 'unchecked');
    expect(
      container.querySelector('[data-checkbox-check]')
    ).not.toBeInTheDocument();

    fireEvent.click(input);

    expect(box).toHaveAttribute('data-state', 'checked');
    const checkSvg = container.querySelector('[data-checkbox-check]');
    expect(checkSvg).toBeInTheDocument();
    expect(checkSvg?.querySelector('path')).toBeInTheDocument();
  });

  it('renders final checked checkmark immediately under reducedMotion="always" with zero timers', () => {
    vi.useFakeTimers();

    const { container } = render(
      <ReducedMotionWrapper>
        <Checkbox label="Instant check" isChecked={true} />
      </ReducedMotionWrapper>
    );

    const box = container.querySelector('[data-checkbox-box]') as HTMLElement;
    expect(box).toHaveAttribute('data-state', 'checked');
    expect(
      container.querySelector('[data-checkbox-check] path')
    ).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Title Typewriter & SlideEffect (TextRoller) reducedMotion behavior', () => {
  it('renders complete typewriter highlight text immediately with zero timers under reducedMotion="always"', () => {
    vi.useFakeTimers();

    render(
      <ReducedMotionWrapper>
        <Title highlightText="Design Systems" highlightTypewriter>
          Modern Design Systems
        </Title>
      </ReducedMotionWrapper>
    );

    expect(screen.getByText(/Modern/)).toBeInTheDocument();
    // `<Typewriter reserveSpace>` exposes the full string via aria-label and renders the visible final text immediately.
    expect(screen.getByLabelText('Design Systems')).toBeInTheDocument();
    expect(screen.getAllByText('Design Systems').length).toBeGreaterThanOrEqual(
      1
    );
    expect(vi.getTimerCount()).toBe(0);
  });

  it('renders TextRoller slide highlight immediately with zero timers under reducedMotion="always"', () => {
    vi.useFakeTimers();

    render(
      <ReducedMotionWrapper>
        <Title
          highlightText="Fast"
          highlightSlide
          alternateAnimation
          alternateHighlightText={['Fluid', 'Accessible']}
        >
          Build Fast Apps
        </Title>
      </ReducedMotionWrapper>
    );

    expect(screen.getByText('Fluid')).toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('supports per-component disableMotion on Title', () => {
    vi.useFakeTimers();

    render(
      <Title highlightText="Instant" highlightTypewriter disableMotion>
        Instant Title
      </Title>
    );

    expect(screen.getByLabelText('Instant')).toBeInTheDocument();
    expect(screen.getAllByText('Instant').length).toBeGreaterThanOrEqual(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('Looping feedback & Accordion motion integration', () => {
  it('disables StatusIndicator pulse and Loader spin under reducedMotion="always" with zero timers', () => {
    vi.useFakeTimers();

    const { container } = render(
      <ReducedMotionWrapper>
        <StatusIndicator status="success" label="Connected" />
        <Loader>Loading</Loader>
      </ReducedMotionWrapper>
    );

    const dot = container.querySelector(
      '[data-role="status-dot"]'
    ) as HTMLElement;
    expect(dot.className).not.toMatch(/as-loop-/);

    const loaderSvg = container.querySelector('svg') as SVGElement;
    expect(loaderSvg.getAttribute('class') ?? '').not.toMatch(/as-loop-/);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('attaches GPU loop classes on active StatusIndicator and Loader without JS setInterval timers', () => {
    vi.useFakeTimers();

    const { container } = render(
      <DesignSystemProvider>
        <StatusIndicator status="success" label="Active" />
        <Loader>Working</Loader>
      </DesignSystemProvider>
    );

    const dot = container.querySelector(
      '[data-role="status-dot"]'
    ) as HTMLElement;
    expect(dot.className).toMatch(/as-loop-/);

    const loaderSvg = container.querySelector('svg') as SVGElement;
    expect(loaderSvg.getAttribute('class') ?? '').toMatch(/as-loop-/);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('opens and closes Accordion cleanly and honors reducedMotion="always"', () => {
    render(
      <ReducedMotionWrapper>
        <Accordion type="single" collapsible>
          <Accordion.Item value="item-1">
            <Accordion.Trigger>Details</Accordion.Trigger>
            <Accordion.Content>Expanded content</Accordion.Content>
          </Accordion.Item>
        </Accordion>
      </ReducedMotionWrapper>
    );

    const trigger = screen.getByText('Details').closest('[aria-expanded]')!;
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('data-state', 'closed');

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('data-state', 'open');
    const region = screen.getByRole('region', { hidden: true });
    expect(region).toHaveAttribute('data-state', 'open');
  });
});

describe('Motion review regressions', () => {
  it('does not remove a new toast when an older stack is dismissed', () => {
    vi.useFakeTimers();
    Toast.success('First', undefined, { duration: 0 });
    Toast.removeAll();
    const id = Toast.success('Second', undefined, { duration: 0 });
    expect(vi.getTimerCount()).toBe(0);
    vi.runAllTimers();
    expect(useToastStore.getState().toasts.map((t) => t.id)).toEqual([id]);
  });

  it('slides the active toggle without clearing previous selections', () => {
    const { container } = render(
      <DesignSystemProvider>
        <ToggleGroup
          items={[
            { id: 'a', value: 'Bold' },
            { id: 'b', value: 'Italic' },
          ]}
        />
      </DesignSystemProvider>
    );
    fireEvent.click(screen.getByText('Bold'));
    fireEvent.click(screen.getByText('Italic'));
    expect(container.querySelectorAll('[data-state="on"]')).toHaveLength(2);
    const indicator = container.querySelector('[data-toggle-group-indicator]');
    expect(indicator?.parentElement).toHaveTextContent('Italic');
  });
});

describe('Stable control geometry', () => {
  function metrics(element: HTMLElement) {
    const css = getComputedStyle(element);
    return [css.borderLeftWidth, css.borderRightWidth, css.fontWeight];
  }

  it('keeps every selector edge when switching to the last segment', () => {
    render(
      <DesignSystemProvider>
        <Selector
          options={['Day', 'Week', 'Month'].map((label) => ({
            label,
            value: label,
          }))}
        />
      </DesignSystemProvider>
    );
    const options = screen.getAllByRole('radio');
    const before = options.map(metrics);
    fireEvent.click(options[2]);
    expect(options[2]).toHaveAttribute('aria-checked', 'true');
    expect(options.map(metrics)).toEqual(before);
  });

  it('reserves the icon border before selection', () => {
    render(
      <DesignSystemProvider>
        <IconPicker isOpen showSearch={false} closeOnSelect={false} />
      </DesignSystemProvider>
    );
    const icon = screen.getByTitle('zoom-in');
    const before = metrics(icon);
    fireEvent.click(icon);
    expect(screen.getByText('zoom-in')).toBeInTheDocument();
    expect(metrics(icon)).toEqual(before);
  });

  it('keeps the menu label weight when opening its dropdown', () => {
    render(
      <DesignSystemProvider>
        <Menubar
          items={[
            { id: 'file', label: 'File', items: [{ id: 'new', label: 'New' }] },
          ]}
        />
      </DesignSystemProvider>
    );
    const trigger = screen.getByRole('menuitem', { name: 'File' });
    const before = metrics(trigger);
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(metrics(trigger)).toEqual(before);
  });
});
