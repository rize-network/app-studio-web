// Pure geometry helpers shared by the web chart renderers.

export interface Point {
  x: number;
  y: number;
}

export interface PlotPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Size used until the container has been measured (server render, tests). */
export const FALLBACK_CHART_WIDTH = 640;

const AXIS_CHARACTER_WIDTH = 7;

const niceStep = (rawStep: number) => {
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const factor =
    normalized <= 1
      ? 1
      : normalized <= 2
      ? 2
      : normalized <= 2.5
      ? 2.5
      : normalized <= 5
      ? 5
      : 10;
  return factor * magnitude;
};

/** Round axis values that always include zero and enclose every value. */
export const getAxisTicks = (values: number[], targetCount = 5): number[] => {
  const finite = values.filter((value) => Number.isFinite(value));
  const min = Math.min(0, ...finite);
  const max = Math.max(0, ...finite);
  if (min === max) return [0, 2, 4, 6, 8, 10];

  const step = niceStep((max - min) / targetCount);
  const first = Math.floor(min / step);
  const last = Math.ceil(max / step);
  const ticks: number[] = [];
  for (let index = first; index <= last; index += 1) {
    // Removes binary noise such as 0.30000000000000004.
    ticks.push(Number((index * step).toPrecision(12)));
  }
  return ticks;
};

/** One notation per axis: compact as soon as a tick reaches 10,000. */
export const createTickFormatter = (ticks: number[]) => {
  const compact = ticks.some((tick) => Math.abs(tick) >= 10000);
  const formatter = new Intl.NumberFormat(
    'en-US',
    compact
      ? { notation: 'compact', maximumFractionDigits: 1 }
      : { maximumFractionDigits: 2 }
  );
  return (value: number) => formatter.format(value);
};

export const getPlotPadding = (tickLabels: string[]): PlotPadding => {
  const longest = Math.max(0, ...tickLabels.map((label) => label.length));
  return {
    top: 12,
    right: 16,
    bottom: 32,
    left: Math.ceil(longest * AXIS_CHARACTER_WIDTH) + 16,
  };
};

/** Shows every nth label, so category names never run into each other. */
export const getLabelStep = (labels: string[], slotWidth: number): number => {
  if (labels.length === 0 || slotWidth <= 0) return 1;
  const longest = Math.max(...labels.map((label) => String(label).length));
  return Math.max(
    1,
    Math.ceil((longest * AXIS_CHARACTER_WIDTH + 8) / slotWidth)
  );
};

/**
 * A smooth path through every point that never overshoots them, so a curve
 * cannot dip under zero between two positive values (monotone cubic).
 */
export const getSmoothPath = (points: Point[]): string => {
  if (points.length === 0) return '';
  const start = `M ${points[0].x},${points[0].y}`;
  if (points.length === 1) return start;

  const slopes = points
    .slice(1)
    .map(
      (point, index) =>
        (point.y - points[index].y) / (point.x - points[index].x || 1)
    );
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes[slopes.length - 1];
    const before = slopes[index - 1];
    const after = slopes[index];
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });

  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index];
    const third = (point.x - previous.x) / 3;
    return `${path} C ${previous.x + third},${
      previous.y + tangents[index] * third
    } ${point.x - third},${point.y - tangents[index + 1] * third} ${point.x},${
      point.y
    }`;
  }, start);
};

/** A bar that is square on the baseline and rounded on its data end. */
export const getBarPath = (
  x: number,
  width: number,
  baseline: number,
  end: number,
  radius: number
): string => {
  const size = Math.abs(end - baseline);
  const r = Math.max(0, Math.min(radius, width / 2, size));
  const inward = end < baseline ? r : -r;
  return [
    `M ${x},${baseline}`,
    `L ${x},${end + inward}`,
    `Q ${x},${end} ${x + r},${end}`,
    `L ${x + width - r},${end}`,
    `Q ${x + width},${end} ${x + width},${end + inward}`,
    `L ${x + width},${baseline}`,
    'Z',
  ].join(' ');
};

/** A pie or donut slice. A full turn needs two arcs: SVG skips a closed one. */
export const getSlicePath = (
  center: Point,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number
): string => {
  const at = (angle: number, radius: number) =>
    `${center.x + Math.cos(angle) * radius},${
      center.y + Math.sin(angle) * radius
    }`;
  const sweep = endAngle - startAngle;

  if (sweep >= Math.PI * 2 - 0.0001) {
    const ring = (radius: number, direction: 0 | 1) =>
      `M ${at(0, radius)} A ${radius} ${radius} 0 1 ${direction} ${at(
        Math.PI,
        radius
      )} A ${radius} ${radius} 0 1 ${direction} ${at(0, radius)} Z`;
    return innerRadius > 0
      ? `${ring(outerRadius, 1)} ${ring(innerRadius, 0)}`
      : ring(outerRadius, 1);
  }

  const largeArc = sweep > Math.PI ? 1 : 0;
  const outer = `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${at(
    endAngle,
    outerRadius
  )}`;
  if (innerRadius <= 0) {
    return `M ${center.x},${center.y} L ${at(
      startAngle,
      outerRadius
    )} ${outer} Z`;
  }
  return `M ${at(startAngle, outerRadius)} ${outer} L ${at(
    endAngle,
    innerRadius
  )} A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${at(
    startAngle,
    innerRadius
  )} Z`;
};

const SVG_COLOR_PROPS = ['fill', 'stroke', 'color', 'stopColor'];

/**
 * SVG elements are not styled by app-studio, so a token such as
 * `color-gray-200` would reach the DOM as an invalid color. This resolves the
 * tokens and drops the style props that only app-studio elements understand.
 */
export const toSvgProps = (
  getColor: (name: string) => string,
  ...styles: Array<Record<string, any> | undefined>
): Record<string, any> => {
  const merged = Object.assign({}, ...styles.filter(Boolean));
  const result: Record<string, any> = {};
  Object.keys(merged).forEach((key) => {
    if (key.startsWith('_') || merged[key] === undefined) return;
    const value = merged[key];
    result[key] =
      SVG_COLOR_PROPS.includes(key) && typeof value === 'string'
        ? getColor(value)
        : value;
  });
  return result;
};
