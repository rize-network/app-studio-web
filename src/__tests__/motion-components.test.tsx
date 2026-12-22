import React from 'react';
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
  ActionSheet,
  Button,
  Checkbox,
  DesignSystemProvider,
  Drawer,
  Loader,
  Modal,
  Pagination,
  ShareButton,
  Slider,
  StatusIndicator,
  Switch,
  Tabs,
  Title,
  Toast,
  Toggle,
  ToggleGroup,
  Tooltip,
} from 'src/components';
import {
  DESIGN_SYSTEM_MOTION_TOKENS,
  MotionSharedLayout,
  OVERLAY_MOTION,
} from 'src/design-system/motion';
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
      // What React itself had planned, as for the modal above.
      act(() => {
        vi.advanceTimersByTime(0);
      });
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

describe('Refined spring physics, overlay sync & border stability guarantees', () => {
  it('uses a restrained low-overshoot linear() spring curve and synchronized panel exit duration', () => {
    const spring = DESIGN_SYSTEM_MOTION_TOKENS.ease?.spring ?? '';
    expect(spring.startsWith('linear(')).toBe(true);
    const values = spring
      .slice('linear('.length, -1)
      .split(',')
      .map((entry) => parseFloat(entry.trim()))
      .filter(Number.isFinite);
    const maxOvershoot = Math.max(...values);
    expect(maxOvershoot).toBeGreaterThan(1);
    expect(maxOvershoot).toBeLessThanOrEqual(1.03);
    expect(OVERLAY_MOTION.panelBackdropExit.duration).toBe('base');
    expect(OVERLAY_MOTION.actionSheetExit.duration).toBe('base');
  });

  it('keeps constant 1px border width on ghost Toggle and ToggleGroup items across active/inactive transitions', () => {
    const { container } = render(
      <DesignSystemProvider>
        <Toggle variant="ghost">Bold</Toggle>
        <ToggleGroup
          variant="ghost"
          items={[
            { id: 'a', value: 'A' },
            { id: 'b', value: 'B' },
          ]}
        />
      </DesignSystemProvider>
    );

    const singleToggle = screen.getByRole('button', { name: 'Bold' });
    expect(singleToggle.className).toContain('bwh-1px');
    expect(singleToggle.className).toContain('bsee-solid');
    expect(singleToggle.className).toContain('bcrr-transparent');

    fireEvent.click(singleToggle);
    expect(singleToggle).toHaveAttribute('data-state', 'on');
    expect(singleToggle.className).toContain('bwh-1px');

    const groupToggleA = container.querySelector(
      '[data-toggle="a"]'
    ) as HTMLElement;
    expect(groupToggleA.className).toContain('bwh-1px');
    fireEvent.click(groupToggleA);
    expect(groupToggleA.className).toContain('bwh-1px');
  });

  it('renders ActionSheet docked to the bottom in column flex without leaking isOpen onto DOM', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    try {
      render(
        <ReducedMotionWrapper>
          <ActionSheet
            isOpen={true}
            onClose={() => {}}
            title="Actions"
            items={[{ id: 'share', value: 'share', label: 'Share' }]}
            showCancel
          />
        </ReducedMotionWrapper>
      );

      const dialog = screen.getByRole('dialog');
      expect(dialog.className).toContain('fdn-column');
      expect(dialog.className).toContain('jct-flex-end');
      expect(dialog.querySelector('[isopen]')).toBeNull();
      const leakedWarning = consoleErrorSpy.mock.calls.some((args) =>
        String(args[0]).includes('isOpen')
      );
      expect(leakedWarning).toBe(false);
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });

  it('preserves clean indicator borders & readable white active label across Tabs variants under DesignSystemProvider', () => {
    const { rerender } = render(
      <DesignSystemProvider>
        <Tabs
          variant="segmented"
          tabs={[
            { title: 'One', content: 'P1' },
            { title: 'Two', content: 'P2' },
          ]}
        />
      </DesignSystemProvider>
    );
    const segTab = screen.getByRole('tab', { name: 'One' });
    expect(segTab.className).toContain('bcrr-transparent');

    rerender(
      <DesignSystemProvider>
        <Tabs
          variant="underline"
          tabs={[
            { title: 'One', content: 'P1' },
            { title: 'Two', content: 'P2' },
          ]}
        />
      </DesignSystemProvider>
    );
    const underlineTab = screen.getByRole('tab', { name: 'One' });
    expect(underlineTab.className).toContain('bcrr-transparent');

    rerender(
      <DesignSystemProvider>
        <Tabs
          variant="pill"
          tabs={[
            { title: 'One', content: 'P1' },
            { title: 'Two', content: 'P2' },
          ]}
        />
      </DesignSystemProvider>
    );
    const pillTab = screen.getByRole('tab', { name: 'One' });
    expect(pillTab.className).toContain('cr-var--color-white');
    expect(pillTab.className).toContain('bcrr-transparent');

    rerender(
      <DesignSystemProvider>
        <Tabs key="compound-pill" variant="pill" defaultValue="one">
          <Tabs.List>
            <Tabs.Trigger value="one">One</Tabs.Trigger>
            <Tabs.Trigger value="two">Two</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="one">P1</Tabs.Content>
          <Tabs.Content value="two">P2</Tabs.Content>
        </Tabs>
      </DesignSystemProvider>
    );
    const compoundPillTab = screen.getByRole('tab', {
      name: 'One',
      selected: true,
    });
    expect(compoundPillTab.className).toContain('cr-var--color-white');
    expect(compoundPillTab.className).toContain('bcrr-transparent');
  });

  it('mounts absolute zero-shift loader overlay in Button and ShareButton when loading', () => {
    const { container } = render(
      <ReducedMotionWrapper>
        <Button isLoading>Save</Button>
        <ShareButton
          label="Share"
          shareData={{ title: 'Demo', url: 'https://example.com' }}
          isLoading
          disableWhenUnsupported={false}
        />
      </ReducedMotionWrapper>
    );

    const statusLoaders = container.querySelectorAll('[role="status"]');
    expect(statusLoaders.length).toBeGreaterThanOrEqual(2);
    // Loaders sit inside an absolute wrapper so button dimensions never expand.
    statusLoaders.forEach((loader) => {
      const parent = loader.parentElement as HTMLElement;
      expect(parent.className).toContain('pn-absolute');
    });
  });

  it('renders GPU translate3d thumb rail synced with Slider track', () => {
    const { container } = render(
      <DesignSystemProvider>
        <Slider value={40} onChange={() => {}} />
      </DesignSystemProvider>
    );

    const track = container.querySelector('[data-slider-track]');
    expect(track).toBeInTheDocument();
    const thumb = screen.getByRole('slider');
    const rail = thumb.parentElement as HTMLElement;
    expect(rail.style.transform).toBe('translate3d(40%, 0, 0)');
  });

  it('preserves active theme-primary background on Switch and Checkbox under DesignSystemProvider', () => {
    const { container } = render(
      <DesignSystemProvider>
        <Switch isChecked={true} label="Notifications" onChange={() => {}} />
        <Checkbox isChecked={true} label="GPU" onChange={() => {}} />
      </DesignSystemProvider>
    );

    const switchTrack = container.querySelector(
      '[data-state="checked"]:not([data-switch-thumb])'
    ) as HTMLElement;
    expect(switchTrack).not.toBeNull();
    expect(switchTrack.className).toContain('bcr-var--theme-primary');

    const checkboxBox = container.querySelector(
      '[data-checkbox-box]'
    ) as HTMLElement;
    expect(checkboxBox).not.toBeNull();
    expect(checkboxBox.className).toContain('bcr-var--theme-primary');
  });

  it('centers Tooltip with exact CSS translate instead of fixed pixel guesses', () => {
    vi.useFakeTimers();
    const { container } = render(
      <DesignSystemProvider>
        <Tooltip
          content="Shortcut ⌘K"
          position="top"
          align="center"
          openDelay={0}
        >
          <button type="button">Hover me</button>
        </Tooltip>
      </DesignSystemProvider>
    );
    const triggerWrap = screen.getByText('Hover me')
      .parentElement as HTMLElement;
    vi.spyOn(triggerWrap, 'getBoundingClientRect').mockReturnValue({
      top: 240,
      bottom: 276,
      left: 300,
      right: 420,
      width: 120,
      height: 36,
      x: 300,
      y: 240,
      toJSON: () => {},
    });
    fireEvent.mouseEnter(screen.getByText('Hover me'));
    act(() => {
      vi.advanceTimersByTime(20);
    });
    const tooltip = container.querySelector('[role="tooltip"]') as HTMLElement;
    expect(tooltip).not.toBeNull();
    expect(tooltip.style.transform).toBe('translate(-50%, -100%)');
    expect(tooltip.style.left).toBe('360px');
  });

  it('prevents MotionSharedLayout from re-triggering FLIP on unrelated re-renders of the same node', () => {
    const animateSpy = vi.fn(() => ({
      cancel: vi.fn(),
      onfinish: null,
      oncancel: null,
    }));

    function LayoutHarness({ active, tick }: { active: number; tick: number }) {
      return (
        <MotionSharedLayout
          duration="base"
          ease="out"
          axis="x"
          data-tick={tick}
        >
          {[0, 1].map((idx) => (
            <div key={idx} style={{ position: 'relative' }}>
              {active === idx && (
                <div data-as-layout-id="pill" data-testid={`pill-${idx}`} />
              )}
            </div>
          ))}
        </MotionSharedLayout>
      );
    }

    const { rerender, getByTestId } = render(
      <LayoutHarness active={0} tick={0} />
    );
    const pill0 = getByTestId('pill-0');
    Object.defineProperty(pill0, 'offsetLeft', {
      configurable: true,
      value: 0,
    });
    Object.defineProperty(pill0, 'offsetWidth', {
      configurable: true,
      value: 80,
    });
    Object.defineProperty(pill0, 'offsetHeight', {
      configurable: true,
      value: 32,
    });
    (pill0 as any).animate = animateSpy;

    // Unrelated re-renders while pill-0 stays at the exact same box must never fire WAAPI
    rerender(<LayoutHarness active={0} tick={1} />);
    rerender(<LayoutHarness active={0} tick={2} />);
    expect(animateSpy).not.toHaveBeenCalled();

    // Switching to pill-1 mounts the target node cleanly
    rerender(<LayoutHarness active={1} tick={3} />);
    expect(getByTestId('pill-1')).toBeInTheDocument();
  });

  it('keeps active outline Pagination border transparent behind its inset sliding indicator', () => {
    render(
      <DesignSystemProvider>
        <Pagination
          currentPage={2}
          totalPages={5}
          variant="outline"
          onPageChange={() => {}}
        />
      </DesignSystemProvider>
    );
    const activeBtn = screen.getByRole('button', { name: 'Page 2' });
    expect(activeBtn.className).toContain('bcrr-transparent');
  });
});
