import React from 'react';
import { useTheme } from 'app-studio';
import { AxisLabelStyles, AxisStyles, GridStyles } from './Chart.style';
import { PlotPadding, toSvgProps } from './Chart.geometry';

interface ChartAxesProps {
  width: number;
  height: number;
  padding: PlotPadding;
  labels: string[];
  labelStep: number;
  ticks: number[];
  formatTick: (value: number) => string;
  getX: (index: number) => number;
  getY: (value: number) => number;
  showGrid?: boolean;
  views?: any;
}

// Draws the grid, the baseline and both rows of labels for bar, line and area charts.
export const ChartAxes: React.FC<ChartAxesProps> = ({
  width,
  height,
  padding,
  labels,
  labelStep,
  ticks,
  formatTick,
  getX,
  getY,
  showGrid = true,
  views,
}) => {
  const { getColor } = useTheme();
  const gridProps = toSvgProps(getColor, GridStyles, views?.grid);
  const axisProps = toSvgProps(getColor, AxisStyles, views?.axis);
  const labelProps = toSvgProps(getColor, AxisLabelStyles, views?.axisLabel);

  return (
    <g data-chart-part="axes" pointerEvents="none">
      {showGrid &&
        ticks
          .filter((tick) => tick !== 0)
          .map((tick) => (
            <line
              key={`grid-${tick}`}
              data-chart-part="grid"
              x1={padding.left}
              x2={width - padding.right}
              y1={getY(tick)}
              y2={getY(tick)}
              {...gridProps}
            />
          ))}
      <line
        data-chart-part="axis"
        x1={padding.left}
        x2={width - padding.right}
        y1={getY(0)}
        y2={getY(0)}
        {...axisProps}
      />
      {ticks.map((tick) => (
        <text
          key={`tick-${tick}`}
          x={padding.left - 10}
          y={getY(tick)}
          textAnchor="end"
          dominantBaseline="middle"
          {...labelProps}
        >
          {formatTick(tick)}
        </text>
      ))}
      {labels.map((label, index) =>
        index % labelStep === 0 ? (
          <text
            key={`label-${index}`}
            x={getX(index)}
            y={height - padding.bottom + 20}
            textAnchor="middle"
            {...labelProps}
          >
            {label}
          </text>
        ) : null
      )}
    </g>
  );
};
