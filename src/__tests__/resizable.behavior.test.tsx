import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Resizable } from '../components/Resizable/Resizable';
import {
  distributeSizes,
  parsePanelSize,
} from '../components/Resizable/Resizable/Resizable.state';

const CONTAINER_WIDTH = 1000;

const panel = (name: string) =>
  screen.getByText(name).closest<HTMLElement>('[data-resizable-panel]')!;

// jsdom has no layout: give every open panel the width its share stands for.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function (this: HTMLElement) {
      const siblings = Array.from(this.parentElement?.children ?? []).filter(
        (element) => element.hasAttribute('data-resizable-panel')
      ) as HTMLElement[];
      const grow = (element: HTMLElement) =>
        parseFloat(getComputedStyle(element).flexGrow) || 0;
      const total = siblings.reduce((sum, item) => sum + grow(item), 0);
      const width = total ? (grow(this) / total) * CONTAINER_WIDTH : 0;
      return { width, height: width } as DOMRect;
    }
  );
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

const growOf = (name: string) =>
  Math.round(parseFloat(getComputedStyle(panel(name)).flexGrow));

describe('Resizable', () => {
  it('sizes its panels from their percentages', () => {
    render(
      <Resizable>
        <Resizable.Panel id="a" defaultSize="30%">
          A
        </Resizable.Panel>
        <Resizable.Handle id="handle1" />
        <Resizable.Panel id="b" defaultSize="70%">
          B
        </Resizable.Panel>
      </Resizable>
    );
    expect(growOf('A')).toBe(30);
    expect(growOf('B')).toBe(70);
    expect(screen.getByRole('separator').getAttribute('aria-valuenow')).toBe(
      '30'
    );
  });

  it('moves only the edge that is dragged and keeps the total', () => {
    const onSizesChange = vi.fn();
    render(
      <Resizable defaultSizes={[30, 40, 30]} onSizesChange={onSizesChange}>
        <Resizable.Panel id="a">A</Resizable.Panel>
        <Resizable.Handle id="handle1" />
        <Resizable.Panel id="b">B</Resizable.Panel>
        <Resizable.Handle id="handle2" />
        <Resizable.Panel id="c">C</Resizable.Panel>
      </Resizable>
    );
    const [first] = screen.getAllByRole('separator');
    fireEvent.mouseDown(first, { clientX: 300 });
    fireEvent.mouseMove(document, { clientX: 400 });
    fireEvent.mouseUp(document);

    const sizes = onSizesChange.mock.calls[0][0].map(Math.round);
    expect(sizes).toEqual([40, 30, 30]);
    expect(onSizesChange).toHaveBeenCalledTimes(1);
  });

  it('stops at the pixel limits without losing space', () => {
    render(
      <Resizable defaultSizes={[50, 50]}>
        <Resizable.Panel id="a" maxSize={600}>
          A
        </Resizable.Panel>
        <Resizable.Handle id="handle1" />
        <Resizable.Panel id="b" minSize={100}>
          B
        </Resizable.Panel>
      </Resizable>
    );
    const handle = screen.getByRole('separator');
    fireEvent.mouseDown(handle, { clientX: 500 });
    fireEvent.mouseMove(document, { clientX: 990 });
    fireEvent.mouseUp(document);
    expect(growOf('A')).toBe(60);
    expect(growOf('B')).toBe(40);
  });

  it('resizes with repeated arrow keys', () => {
    render(
      <Resizable defaultSizes={[50, 50]} keyboardResizeBy={20}>
        <Resizable.Panel id="a">A</Resizable.Panel>
        <Resizable.Handle id="handle1" />
        <Resizable.Panel id="b">B</Resizable.Panel>
      </Resizable>
    );
    const handle = screen.getByRole('separator');
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(growOf('A')).toBe(56);
    expect(handle.getAttribute('aria-valuenow')).toBe('56');
    fireEvent.keyDown(handle, { key: 'Home' });
    expect(growOf('A')).toBe(5);
  });

  it('finds the panels around a handle whatever its id is', () => {
    render(
      <Resizable>
        <Resizable.Panel id="top" defaultSize="50%">
          A
        </Resizable.Panel>
        <Resizable.Handle id="handle7" />
        <Resizable.Panel id="bottom" defaultSize="50%">
          B
        </Resizable.Panel>
      </Resizable>
    );
    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    expect(growOf('A')).toBe(51);
  });

  it('keeps a resize when its parent renders again', () => {
    const Page = () => {
      const [count, setCount] = useState(0);
      return (
        <>
          <button onClick={() => setCount(count + 1)}>Render {count}</button>
          <Resizable defaultSizes={[50, 50]} keyboardResizeBy={100}>
            <Resizable.Panel id="a">A</Resizable.Panel>
            <Resizable.Handle id="handle1" />
            <Resizable.Panel id="b">B</Resizable.Panel>
          </Resizable>
        </>
      );
    };
    render(<Page />);
    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    fireEvent.click(screen.getByRole('button', { name: 'Render 0' }));
    expect(growOf('A')).toBe(60);
  });

  it('puts the panels back on Escape', () => {
    render(
      <Resizable defaultSizes={[50, 50]}>
        <Resizable.Panel id="a">A</Resizable.Panel>
        <Resizable.Handle id="handle1" />
        <Resizable.Panel id="b">B</Resizable.Panel>
      </Resizable>
    );
    fireEvent.mouseDown(screen.getByRole('separator'), { clientX: 500 });
    fireEvent.mouseMove(document, { clientX: 700 });
    expect(growOf('A')).toBe(70);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(growOf('A')).toBe(50);
  });

  it('collapses, expands and restores saved sizes', () => {
    const layout = (
      <Resizable
        defaultSizes={[50, 50]}
        keyboardResizeBy={100}
        autoSaveId="test"
      >
        <Resizable.Panel id="panel1" collapsible>
          A
        </Resizable.Panel>
        <Resizable.Handle id="handle1" withCollapseButton />
        <Resizable.Panel id="panel2">B</Resizable.Panel>
      </Resizable>
    );
    const first = render(layout);
    fireEvent.keyDown(screen.getByRole('separator'), { key: 'ArrowRight' });
    first.unmount();

    render(layout);
    expect(growOf('A')).toBe(60);
    fireEvent.click(
      screen.getByRole('button', { name: 'Collapse panel panel1' })
    );
    expect(screen.queryByText('A')).toBeNull();
    const [collapsed] = screen.getAllByRole('button', {
      name: 'Expand panel panel1',
    });
    fireEvent.keyDown(collapsed, { key: 'Enter' });
    expect(growOf('A')).toBe(60);
  });
});

describe('panel sizes', () => {
  it('reads numbers, percentages and pixels as shares', () => {
    expect(
      [30, '30%', '240px', undefined, 'auto', -4].map(parsePanelSize)
    ).toEqual([30, 30, 240, 0, 0, 0]);
  });

  it('shares what is left between panels without a size', () => {
    expect(distributeSizes([0, 0])).toEqual([50, 50]);
    expect(distributeSizes([20, 0, 0])).toEqual([20, 40, 40]);
    expect(distributeSizes([200, 0])).toEqual([200, 200]);
  });
});
