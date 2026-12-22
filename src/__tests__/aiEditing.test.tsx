import React, { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  ResponsiveProvider,
  ThemeProvider,
  WindowSizeProvider,
} from 'app-studio';
import {
  AnchoredLayer,
  BeforeAfterCompare,
  ChatWidgetWidget,
  ContextSelector,
  EditComponent,
  MediaRangeSelector,
  RegionMaskSelector,
  clampRange,
  computeAnchoredPosition,
  createScreenSource,
  diffWords,
  entityProps,
  maskRegion,
  peaksOf,
  wordsInRange,
  type ContextItem,
  type RegionSelection,
} from 'src/components';

const wrap = (node: React.ReactNode) =>
  render(
    <WindowSizeProvider>
      <ResponsiveProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </ResponsiveProvider>
    </WindowSizeProvider>
  );

/** jsdom lays nothing out: `data-box="left,top,width,height"` says where an element is. */
beforeEach(() => {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: Element) {
      const [x, y, w, h] = (this.getAttribute('data-box') ?? '0,0,0,0')
        .split(',')
        .map(Number);
      return new DOMRect(x, y, w, h);
    }
  );
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

if (typeof DOMRect === 'undefined') {
  vi.stubGlobal(
    'DOMRect',
    class {
      constructor(
        public left = 0,
        public top = 0,
        public width = 0,
        public height = 0
      ) {}
      get x() {
        return this.left;
      }
      get y() {
        return this.top;
      }
      get right() {
        return this.left + this.width;
      }
      get bottom() {
        return this.top + this.height;
      }
    }
  );
}

const Scene: React.FC<{
  onEdit?: (id: string) => void;
  picking?: boolean;
  onPicking?: (picking: boolean) => void;
  onPress?: () => void;
}> = ({ onEdit, picking, onPicking, onPress }) => {
  const [ids, setIds] = useState<string[]>([]);
  return (
    <ContextSelector
      data-testid="scene"
      data-box="0,0,600,600"
      value={ids}
      onChange={setIds}
      onEdit={onEdit}
      picking={picking}
      onPickingChange={onPicking}
    >
      <div data-box="0,0,600,600" {...entityProps({ id: 'bg', label: 'Fond' })}>
        <div
          data-box="100,100,300,120"
          {...entityProps({ id: 'group', label: 'Bloc' })}
        >
          <h1
            data-box="100,100,300,60"
            {...entityProps({ id: 'title', label: 'Titre', detail: 'Texte' })}
          >
            Bonjour
          </h1>
          <p
            data-box="100,170,300,40"
            {...entityProps({ id: 'sub', label: 'Sous-titre' })}
          >
            Suite
          </p>
        </div>
        <button
          type="button"
          onClick={onPress}
          data-box="100,500,100,40"
          {...entityProps({ id: 'cta', label: 'Bouton' })}
        >
          Acheter
        </button>
      </div>
      <output>{ids.join(' ')}</output>
    </ContextSelector>
  );
};
const chosen = () => document.querySelector('output')!.textContent;

describe('ContextSelector', () => {
  it('chooses with a click, adds with Shift, and lets go with a click beside', () => {
    wrap(<Scene />);
    fireEvent.click(screen.getByText('Bonjour'));
    expect(chosen()).toBe('title');
    fireEvent.click(screen.getByText('Suite'), { shiftKey: true });
    expect(chosen()).toBe('title sub');
    fireEvent.click(screen.getByText('Bonjour'), { shiftKey: true });
    expect(chosen()).toBe('sub');
    expect(
      document.querySelectorAll('[data-studio-outline="selected"]')
    ).toHaveLength(1);
    fireEvent.click(screen.getByTestId('scene'));
    expect(chosen()).toBe('');
  });

  it('still chooses when the page keeps a reference to it', () => {
    const ref = React.createRef<HTMLElement>();
    const onChange = vi.fn();
    wrap(
      <ContextSelector ref={ref} value={[]} onChange={onChange}>
        <p {...entityProps({ id: 'title', label: 'Titre' })}>Bonjour</p>
      </ContextSelector>
    );
    fireEvent.click(screen.getByText('Bonjour'));
    expect(onChange).toHaveBeenCalledWith(['title'], expect.anything());
    expect(ref.current?.hasAttribute('data-studio-selector')).toBe(true);
  });

  it('goes to what holds, what is held and what is beside with the arrows', () => {
    const onEdit = vi.fn();
    wrap(<Scene onEdit={onEdit} />);
    const scene = screen.getByTestId('scene');
    fireEvent.click(screen.getByText('Bonjour'));
    fireEvent.keyDown(scene, { key: 'ArrowRight' });
    expect(chosen()).toBe('sub');
    fireEvent.keyDown(scene, { key: 'ArrowUp' });
    expect(chosen()).toBe('group');
    fireEvent.keyDown(scene, { key: 'ArrowDown' });
    expect(chosen()).toBe('title');
    fireEvent.keyDown(scene, { key: 'Enter' });
    expect(onEdit).toHaveBeenCalledWith('title');
    fireEvent.keyDown(scene, { key: 'Escape' });
    expect(chosen()).toBe('');
  });

  it('takes what a drag touches, not the backdrop nor the group around', () => {
    wrap(<Scene />);
    const title = screen.getByText('Bonjour');
    const at = (clientX: number, clientY: number) => ({
      clientX,
      clientY,
      button: 0,
      pointerId: 1,
    });
    fireEvent.pointerDown(title, at(80, 90));
    fireEvent.pointerMove(title, at(420, 240));
    expect(document.querySelector('[data-studio-marquee]')).toBeTruthy();
    fireEvent.pointerUp(title, at(420, 240));
    expect(chosen()).toBe('title sub');
  });

  it('leaves the background of a drawing, even when the drag goes past its edge', () => {
    const Drawing = () => {
      const [value, onChange] = React.useState<string[]>([]);
      return (
        <ContextSelector value={value} onChange={onChange}>
          <output data-testid="taken">{value.join(' ')}</output>
          <i
            data-box="0,0,400,400"
            data-testid="back"
            {...entityProps({ id: 'back', label: 'Fond' })}
          />
          <i
            data-box="50,50,200,40"
            {...entityProps({ id: 'words', label: 'Titre' })}
          />
        </ContextSelector>
      );
    };
    wrap(<Drawing />);
    const back = screen.getByTestId('back');
    const at = (clientX: number, clientY: number) => ({
      clientX,
      clientY,
      button: 0,
      pointerId: 1,
    });
    const drag = (x: number) => {
      fireEvent.pointerDown(back, at(x, 30));
      fireEvent.pointerMove(back, at(420, 120));
      fireEvent.pointerUp(back, at(420, 120));
      return screen.getByTestId('taken').textContent;
    };
    expect(drag(20)).toBe('words');
    // Nothing in front of it there: the background is what was meant.
    expect(drag(300)).toBe('back');
  });

  it('leaves a scene its own drag, and does not take the end of it for a click', () => {
    const onChange = vi.fn();
    wrap(
      <ContextSelector value={[]} onChange={onChange}>
        <div {...entityProps({ id: 'scene', label: 'Scène' })}>
          <canvas data-testid="canvas" />
        </div>
      </ContextSelector>
    );
    const canvas = screen.getByTestId('canvas');
    const at = (clientX: number) => ({
      clientX,
      clientY: 10,
      button: 0,
      pointerId: 1,
    });
    fireEvent.pointerDown(canvas, at(10));
    fireEvent.pointerMove(canvas, at(200));
    expect(document.querySelector('[data-studio-marquee]')).toBeNull();
    fireEvent.pointerUp(canvas, at(200));
    fireEvent.click(canvas);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.pointerDown(canvas, at(10));
    fireEvent.pointerUp(canvas, at(10));
    fireEvent.click(canvas);
    expect(onChange).toHaveBeenCalledWith(['scene'], expect.anything());
  });

  it('leaves a button its own click, except while aiming', () => {
    const onPress = vi.fn();
    const { rerender } = wrap(<Scene onPress={onPress} />);
    fireEvent.click(screen.getByText('Acheter'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(chosen()).toBe('');
    rerender(
      <WindowSizeProvider>
        <ResponsiveProvider>
          <ThemeProvider>
            <Scene onPress={onPress} picking />
          </ThemeProvider>
        </ResponsiveProvider>
      </WindowSizeProvider>
    );
    fireEvent.click(screen.getByText('Acheter'));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(chosen()).toBe('cta');
  });

  it('starts aiming with Alt+I, whatever letter the keyboard writes', () => {
    const onPicking = vi.fn();
    wrap(<Scene onPicking={onPicking} />);
    fireEvent.keyDown(window, { key: 'ˆ', code: 'KeyI', altKey: true });
    expect(onPicking).toHaveBeenCalledWith(true);
  });

  it('offers what is on screen, closest to the selection first', () => {
    wrap(<Scene />);
    const root = screen.getByTestId('scene');
    const source = createScreenSource({
      root: () => root,
      near: () => ['title'],
    });
    const items = (source.items as () => ReadonlyArray<ContextItem>)();
    expect(items.map((item) => item.id)).toEqual([
      'title',
      'sub',
      'cta',
      'group',
      'bg',
    ]);
    expect(items[1].detail).toBe('next to Titre');
    expect(items[2].detail).toBeUndefined();
  });
});

describe('AnchoredLayer', () => {
  it('goes next to what fills the height, rather than over it', () => {
    const tall = { top: 60, left: 400, width: 200, height: 700 };
    const viewport = { top: 0, left: 0, width: 1200, height: 800 };
    const layer = { width: 300, height: 240 };
    const beside = computeAnchoredPosition({
      anchor: tall,
      layer,
      viewport,
      flip: 'any',
    });
    expect([beside.side, beside.left]).toEqual(['right', 608]);
    expect(
      computeAnchoredPosition({ anchor: tall, layer, viewport }).left
    ).toBe(400);
    const small = { ...tall, height: 100 };
    expect(
      computeAnchoredPosition({ anchor: small, layer, viewport, flip: 'any' })
        .side
    ).toBe('bottom');
  });

  it('leaves an app that has its own colours the last word', () => {
    const target = document.createElement('button');
    const app = document.createElement('div');
    app.setAttribute('data-theme', 'dark');
    app.setAttribute('data-layer-root', '');
    app.appendChild(target);
    document.body.appendChild(app);
    wrap(
      <AnchoredLayer anchor={target} open>
        <p>Menu</p>
      </AnchoredLayer>
    );
    const layer = screen.getByText('Menu').closest('[data-anchored-layer]')!;
    expect(app.contains(layer)).toBe(true);
    expect(layer.hasAttribute('data-theme')).toBe(false);
    app.remove();
  });
});

describe('EditComponent', () => {
  it('runs an action, opens a panel, and closes one thing at a time', () => {
    const target = document.createElement('div');
    target.setAttribute('data-box', '100,300,200,50');
    document.body.appendChild(target);
    const onToolAction = vi.fn();
    const onClose = vi.fn();
    wrap(
      <EditComponent
        targetElement={target}
        items={[
          { id: 'rewrite', label: 'Réécrire', actionOnly: true },
          { id: 'color', label: 'Couleurs' },
        ]}
        onToolAction={onToolAction}
        renderPanel={(id) => <p>Panneau {id}</p>}
        onClose={onClose}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Réécrire' }));
    expect(onToolAction).toHaveBeenCalledWith('rewrite');
    fireEvent.click(screen.getByRole('button', { name: 'Couleurs' }));
    expect(screen.getByText('Panneau color')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Panneau color')).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    target.remove();
  });

  it('shows nothing without a target, and folds a long list', () => {
    const items = Array.from({ length: 8 }, (_, i) => ({
      id: `a${i}`,
      label: `Action ${i}`,
    }));
    const { rerender } = wrap(
      <EditComponent targetElement={null} items={items} />
    );
    expect(screen.queryByRole('toolbar')).toBeNull();
    rerender(
      <ThemeProvider>
        <EditComponent
          anchor={{
            getBoundingClientRect: () => ({
              top: 200,
              left: 200,
              width: 10,
              height: 10,
            }),
          }}
          items={items}
        />
      </ThemeProvider>
    );
    expect(screen.getAllByRole('button')).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(screen.getAllByRole('button')).toHaveLength(8);
  });
});

describe('diffWords', () => {
  it('gives back both texts', () => {
    const pairs = [
      ['Une équipe IA réduit le temps', 'Une équipe réduit de 60 % le temps'],
      ['', 'Nouveau'],
      ['Même texte.', 'Même texte.'],
      ['a b c d', 'x b y d'],
    ];
    for (const [before, after] of pairs) {
      const parts = diffWords(before, after);
      const side = (skip: string) =>
        parts
          .filter((part) => part.type !== skip)
          .map((part) => part.text)
          .join('');
      expect(side('added')).toBe(before);
      expect(side('removed')).toBe(after);
    }
  });
});

describe('BeforeAfterCompare', () => {
  const before = [
    { id: 'h', text: 'Un titre long', label: 'Titre' },
    { id: 'p', text: 'Un paragraphe.', label: 'Paragraphe' },
    { id: 'q', text: 'Rien ne change ici.' },
  ];
  const variants = [
    {
      id: 'v1',
      label: 'V1',
      value: [
        { id: 'h', text: 'Un titre' },
        { id: 'p', text: 'Deux paragraphes.' },
        { id: 'q', text: 'Rien ne change ici.' },
      ],
    },
  ];

  it('applies the blocks that were not refused', () => {
    const onApply = vi.fn();
    wrap(
      <BeforeAfterCompare
        kind="text"
        before={before}
        variants={variants}
        onApply={onApply}
        onKeep={vi.fn()}
      />
    );
    expect(document.querySelectorAll('[data-diff-block]')).toHaveLength(2);
    const paragraph = screen.getByRole('group', { name: 'Paragraphe' });
    fireEvent.click(paragraph.querySelectorAll('button')[1]);
    expect(paragraph).toHaveTextContent('Un paragraphe.');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalledWith({
      variantId: 'v1',
      acceptedBlocks: ['h'],
    });
  });

  it('shows the original while Space is held, and refuses a stale proposal', () => {
    const onKeep = vi.fn();
    const onRebase = vi.fn();
    wrap(
      <BeforeAfterCompare
        kind="image"
        before="/avant.png"
        variants={[
          { id: 'a', label: 'V1', value: '/a.png' },
          { id: 'b', label: 'V2', value: '/b.png' },
        ]}
        onApply={vi.fn()}
        onKeep={onKeep}
        stale
        onRebase={onRebase}
      />
    );
    const split = () =>
      document
        .querySelector('[data-split-compare]')!
        .getAttribute('data-split-compare');
    expect(split()).toBe('split');
    fireEvent.keyDown(window, { code: 'Space' });
    expect(split()).toBe('before');
    fireEvent.keyUp(window, { code: 'Space' });
    expect(split()).toBe('split');
    fireEvent.click(screen.getByRole('button', { name: 'V2' }));
    expect(document.querySelector('img[src="/b.png"]')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Apply' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Redo' }));
    expect(onRebase).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Keep the original' }));
    expect(onKeep).toHaveBeenCalled();
  });
});

describe('MediaRangeSelector', () => {
  const words = [
    { text: 'Découvrez', start: 0, end: 0.6 },
    { text: 'la', start: 0.6, end: 0.8 },
    { text: 'box', start: 0.8, end: 1.4 },
  ];

  it('chooses words, extends with Shift and moves an edge with the arrows', () => {
    const Harness = () => {
      const [range, setRange] = useState<{ start: number; end: number } | null>(
        null
      );
      return (
        <>
          <MediaRangeSelector
            src="/voix.mp3"
            peaks={[0.2, 0.8, 0.4]}
            duration={2}
            words={words}
            value={range}
            onChange={setRange}
          />
          <output>{range && `${range.start} ${range.end.toFixed(1)}`}</output>
        </>
      );
    };
    wrap(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'la' }));
    expect(chosen()).toBe('0.6 0.8');
    fireEvent.click(screen.getByRole('button', { name: 'box' }), {
      shiftKey: true,
    });
    expect(chosen()).toBe('0.6 1.4');
    expect(screen.getByRole('button', { name: 'Découvrez' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    fireEvent.keyDown(
      screen.getByRole('slider', { name: 'End of the passage' }),
      {
        key: 'ArrowRight',
      }
    );
    expect(chosen()).toBe('0.6 1.5');
  });

  it('keeps a range inside the media', () => {
    expect(clampRange({ start: 5, end: -1 }, 3)).toEqual({ start: 0, end: 3 });
    expect(clampRange({ start: 2.99, end: 2.99 }, 3)).toEqual({
      start: 2.95,
      end: 3,
    });
    expect(
      wordsInRange(words, { start: 0.5, end: 0.9 }).map((word) => word.text)
    ).toEqual(['la']);
    expect(peaksOf(new Float32Array([0, 0.5, -0.25, 0]), 2)).toEqual([1, 0.5]);
  });
});

describe('RegionMaskSelector', () => {
  it('draws a rectangle, adds brush strokes and undoes them', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const onChange = vi.fn<(selection: RegionSelection | null) => void>();
    wrap(
      <RegionMaskSelector
        onChange={onChange}
        naturalWidth={200}
        naturalHeight={100}
      >
        <div />
      </RegionMaskSelector>
    );
    const area = screen.getByRole('application');
    area.setAttribute('data-box', '0,0,200,100');
    const draw = (from: number[], to: number[]) => {
      const at = ([clientX, clientY]: number[]) => ({
        clientX,
        clientY,
        button: 0,
        pointerId: 1,
      });
      fireEvent.pointerDown(area, at(from));
      fireEvent.pointerMove(area, at(to));
      fireEvent.pointerUp(area, at(to));
    };
    draw([20, 10], [120, 60]);
    expect(onChange.mock.lastCall![0]!.region).toEqual({
      x: 0.1,
      y: 0.1,
      width: 0.5,
      height: 0.5,
    });
    draw([50, 50], [50, 50]); // a click is not a rectangle
    expect(onChange).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Brush' }));
    draw([150, 50], [160, 50]);
    expect(onChange.mock.lastCall![0]!.strokes).toHaveLength(2);
    fireEvent.click(
      screen.getByRole('button', { name: 'Undo the last stroke' })
    );
    expect(onChange.mock.lastCall![0]!.strokes).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(onChange.mock.lastCall![0]).toBeNull();
    fireEvent.keyDown(area, { key: 'ArrowRight' });
    expect(onChange.mock.lastCall![0]!.region.x).toBeCloseTo(0.37);
  });

  it('counts the width of the brush, at the ratio of the picture', () => {
    const region = maskRegion(
      [{ tool: 'brush', size: 0.1, points: [{ x: 0.5, y: 0.5 }] }],
      2
    )!;
    expect(region.width).toBeCloseTo(0.1);
    expect(region.height).toBeCloseTo(0.2);
  });
});

describe('ChatWidgetWidget', () => {
  const send = (text: string) => {
    fireEvent.click(screen.getByRole('button', { name: 'Open the chat' }));
    const field = document.querySelector('textarea')!;
    fireEvent.change(field, { target: { value: text } });
    fireEvent.keyDown(field, { key: 'Enter' });
  };

  it('never makes up an answer', async () => {
    vi.useFakeTimers();
    wrap(<ChatWidgetWidget />);
    send('Bonjour');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });
    vi.useRealTimers();
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/I received|executed/);
  });

  it('shows the answer it is given, or why there is none', async () => {
    const onSendMessage = vi
      .fn()
      .mockResolvedValueOnce('Voici.')
      .mockRejectedValueOnce(new Error('Hub fermé.'));
    wrap(<ChatWidgetWidget onSendMessage={onSendMessage} />);
    send('Un');
    expect(await screen.findByText('Voici.')).toBeInTheDocument();
    const field = document.querySelector('textarea')!;
    await waitFor(() => expect(field).not.toBeDisabled());
    fireEvent.change(field, { target: { value: 'Deux' } });
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(await screen.findByText('Hub fermé.')).toBeInTheDocument();
  });
});
