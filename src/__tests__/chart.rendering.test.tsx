import React from 'react';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Chart } from '../components/Chart/Chart';
import {
  getAxisTicks,
  getLabelStep,
  getSlicePath,
  getSmoothPath,
  toSvgProps,
} from '../components/Chart/Chart/Chart.geometry';

const months = {
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { name: 'Revenue', data: [10, 40, 30] },
    { name: 'Costs', data: [5, 20, 25] },
  ],
};
const devices = [
  { label: 'Mobile', value: 60 },
  { label: 'Desktop', value: 30 },
  { label: 'Tablet', value: 10 },
];
const parts = (container: HTMLElement, name: string) =>
  Array.from(container.querySelectorAll(`[data-chart-part="${name}"]`));

let resize: (() => void) | undefined;
let size = { width: 800, height: 400 };

beforeEach(() => {
  size = { width: 800, height: 400 };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    }
  );
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(
    () => size.width
  );
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(
    () => size.height
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Chart', () => {
  it('draws at the size of its container and follows it', () => {
    const { container } = render(
      <Chart type="bar" data={months} animated={false} />
    );
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 800 400');

    size = { width: 320, height: 180 };
    act(() => resize?.());
    expect(svg.getAttribute('viewBox')).toBe('0 0 320 180');
  });

  it('honours a size given in pixels', () => {
    const { container } = render(
      <Chart
        type="line"
        data={months}
        width={300}
        height={150}
        animated={false}
      />
    );
    expect(container.querySelector('svg')!.getAttribute('viewBox')).toBe(
      '0 0 300 150'
    );
  });

  it('fills the surface of an area chart, and only that one', () => {
    const line = render(<Chart type="line" data={months} animated={false} />);
    expect(parts(line.container, 'line')).toHaveLength(2);
    expect(parts(line.container, 'area')).toHaveLength(0);
    line.unmount();

    const area = render(<Chart type="area" data={months} animated={false} />);
    expect(parts(area.container, 'line')).toHaveLength(2);
    expect(parts(area.container, 'area')).toHaveLength(2);
  });

  it('gives every chart its own definitions', () => {
    const { container } = render(
      <>
        <Chart type="area" data={months} animated={false} />
        <Chart type="area" data={months} animated={false} />
      </>
    );
    const ids = Array.from(container.querySelectorAll('svg [id]')).map(
      (element) => element.id
    );
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('never leaks a color token or a style prop into the SVG', () => {
    const { container } = render(
      <>
        <Chart type="bar" data={months} animated={false} />
        <Chart type="area" data={months} animated={false} />
        <Chart type="donut" dataPoints={devices} animated={false} />
      </>
    );
    container.querySelectorAll('svg *').forEach((element) => {
      ['fill', 'stroke', 'stop-color'].forEach((attribute) => {
        expect(element.getAttribute(attribute) ?? '').not.toMatch(
          /^(color|theme)-/
        );
      });
      expect(element.hasAttribute('_hover')).toBe(false);
    });
  });

  it('reads out every series of a category on hover and from the keyboard', () => {
    render(
      <Chart
        type="line"
        title="Results"
        data={months}
        animated={false}
        formatValue={(value) => `$${value}`}
      />
    );
    const plot = screen.getByRole('img', { name: 'Results' });

    fireEvent.keyDown(plot, { key: 'ArrowRight' });
    expect(screen.getByRole('status').textContent).toContain('Jan');
    fireEvent.keyDown(plot, { key: 'End' });
    const readout = screen.getByRole('status');
    expect(readout.textContent).toContain('Mar');
    expect(readout.textContent).toContain('$30');
    expect(readout.textContent).toContain('$25');

    fireEvent.keyDown(plot, { key: 'Escape' });
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.mouseMove(plot, { clientX: 5 });
    expect(screen.getByRole('status').textContent).toContain('Jan');
  });

  it('hides a series from its legend entry', () => {
    const { container } = render(
      <Chart type="bar" data={months} animated={false} />
    );
    expect(parts(container, 'bar')).toHaveLength(6);
    const entry = screen.getByRole('button', { name: 'Costs' });
    expect(entry.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(entry);
    expect(entry.getAttribute('aria-pressed')).toBe('false');
    expect(parts(container, 'bar')).toHaveLength(3);
  });

  it.each(['top', 'right', 'bottom', 'left'] as const)(
    'renders the legend at the %s',
    (legendPosition) => {
      render(
        <Chart
          type="bar"
          data={months}
          legendPosition={legendPosition}
          animated={false}
        />
      );
      expect(screen.getByRole('button', { name: 'Revenue' })).toBeTruthy();
    }
  );

  it('reports the clicked slice even while another one is hidden', () => {
    const onDataPointClick = vi.fn();
    render(
      <Chart
        type="pie"
        dataPoints={devices}
        onDataPointClick={onDataPointClick}
        animated={false}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mobile' }));
    fireEvent.click(screen.getByRole('button', { name: /^Tablet: 10/ }));
    expect(onDataPointClick).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Tablet' }),
      2
    );
  });

  it('gives screen readers the same numbers as a table', () => {
    render(<Chart type="bar" title="Results" data={months} animated={false} />);
    const table = screen.getByRole('table', { name: 'Results' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByRole('row', { name: 'Feb 40 20' })).toBeTruthy();
  });

  it('draws one category, zeros and negative values without invalid geometry', () => {
    const { container } = render(
      <>
        <Chart
          type="line"
          data={{ labels: ['Only'], series: [{ name: 'A', data: [4] }] }}
          animated={false}
        />
        <Chart
          type="bar"
          data={{ labels: ['A', 'B'], series: [{ name: 'A', data: [-5, 5] }] }}
          animated={false}
        />
        <Chart
          type="pie"
          dataPoints={[{ label: 'None', value: 0 }]}
          animated={false}
        />
      </>
    );
    expect(container.innerHTML).not.toContain('NaN');
    expect(container.innerHTML).not.toContain('Infinity');
    expect(parts(container, 'point')).toHaveLength(1);
    expect(parts(container, 'empty')).toHaveLength(1);
  });
});

describe('Chart geometry', () => {
  it('picks round ticks that enclose the values and zero', () => {
    expect(getAxisTicks([12, 97])).toEqual([0, 20, 40, 60, 80, 100]);
    expect(getAxisTicks([0, 0])[0]).toBe(0);
    const mixed = getAxisTicks([-30, 80]);
    expect(mixed[0]).toBeLessThanOrEqual(-30);
    expect(mixed[mixed.length - 1]).toBeGreaterThanOrEqual(80);
    expect(mixed).toContain(0);
  });

  it('skips labels that would overlap', () => {
    expect(getLabelStep(['Jan', 'Feb'], 100)).toBe(1);
    expect(getLabelStep(['January', 'February'], 20)).toBeGreaterThan(1);
  });

  it('never overshoots the values it joins', () => {
    const path = getSmoothPath([
      { x: 0, y: 100 },
      { x: 10, y: 100 },
      { x: 20, y: 0 },
    ]);
    const ys = (path.match(/,(-?[\d.]+)/g) ?? []).map((y) =>
      Number(y.slice(1))
    );
    expect(Math.max(...ys)).toBeLessThanOrEqual(100);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
  });

  it('closes a slice that covers the whole circle', () => {
    const path = getSlicePath({ x: 50, y: 50 }, 40, 0, 0, Math.PI * 2);
    expect(path.match(/A /g)).toHaveLength(2);
  });

  it('resolves tokens and drops app-studio only props', () => {
    expect(
      toSvgProps((name) => `var(--${name})`, {
        stroke: 'color-gray-200',
        strokeWidth: '1px',
        _hover: { stroke: 'red' },
      })
    ).toEqual({ stroke: 'var(--color-gray-200)', strokeWidth: '1px' });
  });
});
