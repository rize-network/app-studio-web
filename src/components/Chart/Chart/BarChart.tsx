import React from 'react';
import { useTheme } from 'app-studio';
import { BarStyles } from './Chart.style';
import { getBarPath, toSvgProps } from './Chart.geometry';
import { ChartAxes } from './ChartAxes';
import { ChartDataTable } from './ChartDataTable';
import { CartesianChartProps, useCartesianPlot } from './useCartesianPlot';

const MAX_BAR_WIDTH = 32;
const BAR_GAP = 2;

interface BarChartProps extends CartesianChartProps {
  onBarClick?: (seriesName: string, index: number) => void;
}

// Defines the BarChart functional component, responsible for rendering a grouped bar chart from the provided data, dimensions, and interaction handlers.
export const BarChart: React.FC<BarChartProps> = (props) => {
  const { animationProgress, showGrid = true, onBarClick, views } = props;
  const { getColor } = useTheme();
  const {
    activeIndex,
    axes,
    getColorOf,
    getX,
    getY,
    padding,
    plotHeight,
    series,
    slotWidth,
    svgProps,
    table,
  } = useCartesianPlot({ ...props, layout: 'slots' });

  const barWidth = Math.max(
    1,
    Math.min(
      MAX_BAR_WIDTH,
      (slotWidth * 0.72 - BAR_GAP * (series.length - 1)) /
        Math.max(series.length, 1)
    )
  );
  const groupWidth =
    series.length * barWidth + Math.max(0, series.length - 1) * BAR_GAP;
  const { rx, ry, ...barProps } = toSvgProps(getColor, BarStyles, views?.bar);
  const radius = parseFloat(String(rx ?? ry ?? 4)) || 0;
  const baseline = getY(0);

  return (
    <>
      <svg {...svgProps}>
        {activeIndex !== null && (
          <rect
            data-chart-part="highlight"
            x={getX(activeIndex) - slotWidth / 2}
            y={padding.top}
            width={slotWidth}
            height={plotHeight}
            rx={4}
            fill={getColor('color-gray-500')}
            opacity={0.08}
          />
        )}
        <ChartAxes {...axes} showGrid={showGrid} views={views} />
        {series.map((item, seriesIndex) =>
          item.data.map((value, index) => {
            if (typeof value !== 'number' || index >= axes.labels.length) {
              return null;
            }
            const end = baseline + (getY(value) - baseline) * animationProgress;
            return (
              <path
                key={`${seriesIndex}-${index}`}
                data-chart-part="bar"
                d={getBarPath(
                  getX(index) -
                    groupWidth / 2 +
                    seriesIndex * (barWidth + BAR_GAP),
                  barWidth,
                  baseline,
                  end,
                  radius
                )}
                fill={getColorOf(item)}
                {...barProps}
                cursor={onBarClick ? 'pointer' : 'default'}
                onClick={
                  onBarClick ? () => onBarClick(item.name, index) : undefined
                }
              />
            );
          })
        )}
      </svg>
      <ChartDataTable {...table} />
    </>
  );
};
