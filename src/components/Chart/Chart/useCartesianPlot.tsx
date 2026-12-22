import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTheme } from 'app-studio';
import { ChartData, ChartSeries } from './Chart.type';
import {
  createTickFormatter,
  getAxisTicks,
  getLabelStep,
  getPlotPadding,
} from './Chart.geometry';
import { ChartTooltipContent } from './ChartTooltip';

export interface CartesianChartProps {
  data: ChartData;
  width: number;
  height: number;
  animationProgress: number;
  showGrid?: boolean;
  label?: string;
  formatValue?: (value: number) => string;
  showTooltip: (x: number, y: number, content: React.ReactNode) => void;
  hideTooltip: () => void;
  views?: any;
}

export type VisibleSeries = ChartSeries & { hidden?: boolean };

interface CartesianPlotOptions extends CartesianChartProps {
  // Bars sit in the middle of a slot; lines start and end on the plot edges.
  layout: 'slots' | 'edges';
}

const defaultFormatValue = (value: number) => value.toLocaleString('en-US');

// Scales, axis labels and the shared hover and keyboard readout for bar, line and area charts.
export const useCartesianPlot = ({
  data,
  width,
  height,
  layout,
  label,
  formatValue = defaultFormatValue,
  showTooltip,
  hideTooltip,
}: CartesianPlotOptions) => {
  const { getColor } = useTheme();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const series = useMemo(
    () =>
      (data.series as VisibleSeries[]).filter(
        (item) => !item.hidden
      ) as VisibleSeries[],
    [data]
  );
  const labels = data.labels;
  const count = labels.length;

  const ticks = useMemo(
    () => getAxisTicks(series.flatMap((item) => item.data)),
    [series]
  );
  const formatTick = useMemo(() => createTickFormatter(ticks), [ticks]);
  const padding = useMemo(
    () => getPlotPadding(ticks.map(formatTick)),
    [ticks, formatTick]
  );

  const plotWidth = Math.max(0, width - padding.left - padding.right);
  const plotHeight = Math.max(0, height - padding.top - padding.bottom);
  const domainMin = ticks[0];
  const domainMax = ticks[ticks.length - 1];
  const slotWidth =
    layout === 'slots'
      ? plotWidth / Math.max(count, 1)
      : plotWidth / Math.max(count - 1, 1);

  const getX = (index: number) => {
    if (layout === 'slots') return padding.left + (index + 0.5) * slotWidth;
    return count === 1
      ? padding.left + plotWidth / 2
      : padding.left + index * slotWidth;
  };
  const getY = (value: number) =>
    padding.top +
    (1 - (value - domainMin) / (domainMax - domainMin)) * plotHeight;

  const getColorOf = useCallback(
    (item: ChartSeries) => getColor(item.color || 'color-gray-500'),
    [getColor]
  );

  const clearActive = useCallback(() => {
    setActiveIndex(null);
    hideTooltip();
  }, [hideTooltip]);

  // The data can shrink while a category is hovered.
  useEffect(() => {
    if (activeIndex !== null && activeIndex >= count) clearActive();
  }, [activeIndex, count, clearActive]);

  const activate = (index: number) => {
    if (index < 0 || index >= count) return;
    setActiveIndex(index);
    const values = series
      .map((item) => item.data[index])
      .filter((value) => typeof value === 'number');
    showTooltip(
      getX(index),
      values.length ? getY(Math.max(...values)) : padding.top,
      <ChartTooltipContent
        title={labels[index]}
        rows={series.map((item) => ({
          name: item.name,
          color: getColorOf(item),
          value:
            typeof item.data[index] === 'number'
              ? formatValue(item.data[index])
              : '–',
        }))}
      />
    );
  };

  const handleMouseMove = (event: React.MouseEvent<SVGSVGElement>) => {
    if (count === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const scale = rect.width ? width / rect.width : 1;
    const x = (event.clientX - rect.left) * scale - padding.left;
    const position = layout === 'slots' ? x / slotWidth - 0.5 : x / slotWidth;
    const index = Math.min(count - 1, Math.max(0, Math.round(position)));
    if (index !== activeIndex) activate(index);
  };

  const handleKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    const last = count - 1;
    const next =
      event.key === 'ArrowRight'
        ? Math.min(last, (activeIndex ?? -1) + 1)
        : event.key === 'ArrowLeft'
        ? Math.max(0, (activeIndex ?? count) - 1)
        : event.key === 'Home'
        ? 0
        : event.key === 'End'
        ? last
        : null;
    if (next === null) {
      if (event.key === 'Escape') clearActive();
      return;
    }
    event.preventDefault();
    activate(next);
  };

  const svgProps: React.SVGProps<SVGSVGElement> = {
    viewBox: `0 0 ${width} ${height}`,
    width: '100%',
    height: '100%',
    role: 'img',
    'aria-label': label,
    tabIndex: count > 0 ? 0 : undefined,
    onMouseMove: handleMouseMove,
    onMouseLeave: clearActive,
    onKeyDown: handleKeyDown,
    onBlur: clearActive,
    style: { position: 'absolute', inset: 0, display: 'block' },
  };

  const table = {
    caption: label ?? 'Chart data',
    columns: series.map((item) => item.name),
    rows: labels.map((category, index) => ({
      label: category,
      values: series.map((item) =>
        typeof item.data[index] === 'number'
          ? formatValue(item.data[index])
          : '–'
      ),
    })),
  };

  const axes = {
    width,
    height,
    padding,
    labels,
    labelStep: getLabelStep(labels, slotWidth),
    ticks,
    formatTick,
    getX,
    getY,
  };

  return {
    activeIndex,
    axes,
    getColorOf,
    getX,
    getY,
    padding,
    plotHeight,
    plotWidth,
    series,
    slotWidth,
    svgProps,
    table,
  };
};
