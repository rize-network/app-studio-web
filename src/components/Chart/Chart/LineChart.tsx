import React, { useId } from 'react';
import { useTheme } from 'app-studio';
import { AreaStyles, LineStyles, PointStyles } from './Chart.style';
import { getSmoothPath, toSvgProps } from './Chart.geometry';
import { ChartAxes } from './ChartAxes';
import { ChartDataTable } from './ChartDataTable';
import { CartesianChartProps, useCartesianPlot } from './useCartesianPlot';

// Above this many categories, only the hovered points are drawn.
const MAX_CATEGORIES_WITH_POINTS = 12;

interface LineChartProps extends CartesianChartProps {
  // Fills the surface under each line. This is what sets `area` apart from `line`.
  filled?: boolean;
  onPointClick?: (seriesName: string, index: number) => void;
}

// Defines the main LineChart functional component, responsible for rendering line and area charts with customizable data, dimensions, animations, and interactivity.
export const LineChart: React.FC<LineChartProps> = (props) => {
  const {
    animationProgress,
    showGrid = true,
    filled = false,
    onPointClick,
    views,
    width,
    height,
  } = props;
  const { getColor } = useTheme();
  // Several charts share one document, so every definition needs its own id.
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const {
    activeIndex,
    axes,
    getColorOf,
    getX,
    getY,
    padding,
    plotHeight,
    series,
    svgProps,
    table,
  } = useCartesianPlot({ ...props, layout: 'edges' });

  const count = axes.labels.length;
  const areaProps = toSvgProps(getColor, AreaStyles, views?.area);
  const lineProps = toSvgProps(getColor, LineStyles, views?.line);
  const { r, ...pointProps } = toSvgProps(getColor, PointStyles, views?.point);
  const radius = parseFloat(String(r)) || 4;
  const baseline = getY(0);

  return (
    <>
      <svg {...svgProps}>
        <defs>
          <clipPath id={`${id}-reveal`}>
            <rect
              x={0}
              y={0}
              width={width * animationProgress}
              height={height}
            />
          </clipPath>
          {filled &&
            series.map((item, index) => (
              <linearGradient
                key={index}
                id={`${id}-fill-${index}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor={getColorOf(item)}
                  stopOpacity={0.28}
                />
                <stop
                  offset="100%"
                  stopColor={getColorOf(item)}
                  stopOpacity={0.02}
                />
              </linearGradient>
            ))}
        </defs>
        <ChartAxes {...axes} showGrid={showGrid} views={views} />
        {activeIndex !== null && (
          <line
            data-chart-part="crosshair"
            x1={getX(activeIndex)}
            x2={getX(activeIndex)}
            y1={padding.top}
            y2={padding.top + plotHeight}
            stroke={getColor('color-gray-400')}
            strokeWidth={1}
          />
        )}
        <g clipPath={`url(#${id}-reveal)`}>
          {series.map((item, seriesIndex) => {
            const color = getColorOf(item);
            const points = item.data
              .slice(0, count)
              .map((value, index) => ({ value, index }))
              .filter(({ value }) => typeof value === 'number')
              .map(({ value, index }) => ({
                index,
                x: getX(index),
                y: getY(value),
              }));
            if (points.length === 0) return null;
            const line = getSmoothPath(points);
            const last = points[points.length - 1];
            return (
              <g key={seriesIndex}>
                {filled && points.length > 1 && (
                  <path
                    data-chart-part="area"
                    d={`${line} L ${last.x},${baseline} L ${points[0].x},${baseline} Z`}
                    fill={`url(#${id}-fill-${seriesIndex})`}
                    {...areaProps}
                  />
                )}
                {points.length > 1 && (
                  <path
                    data-chart-part="line"
                    d={line}
                    stroke={color}
                    {...lineProps}
                  />
                )}
                {points
                  .filter(
                    (point) =>
                      count <= MAX_CATEGORIES_WITH_POINTS ||
                      points.length === 1 ||
                      point.index === activeIndex
                  )
                  .map((point) => (
                    <circle
                      key={point.index}
                      data-chart-part="point"
                      cx={point.x}
                      cy={point.y}
                      r={point.index === activeIndex ? radius + 1.5 : radius}
                      fill={color}
                      {...pointProps}
                      cursor={onPointClick ? 'pointer' : 'default'}
                      onClick={
                        onPointClick
                          ? () => onPointClick(item.name, point.index)
                          : undefined
                      }
                    />
                  ))}
              </g>
            );
          })}
        </g>
      </svg>
      <ChartDataTable {...table} />
    </>
  );
};
