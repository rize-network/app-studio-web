import React, { useState } from 'react';
import { useTheme } from 'app-studio';
import { ChartDataPoint } from './Chart.type';
import { AxisLabelStyles, PieSliceStyles, DEFAULT_COLORS } from './Chart.style';
import { getSlicePath, toSvgProps } from './Chart.geometry';
import { ChartDataTable } from './ChartDataTable';
import { ChartTooltipContent } from './ChartTooltip';

const FULL_TURN = Math.PI * 2;
const START_ANGLE = -Math.PI / 2;
// Below this share, the percentage no longer fits inside the slice.
const MIN_LABELLED_SHARE = 0.06;
const MIN_LABELLED_THICKNESS = 32;

interface PieChartProps {
  dataPoints: ChartDataPoint[];
  width: number;
  height: number;
  animationProgress: number;
  isDonut?: boolean;
  label?: string;
  formatValue?: (value: number) => string;
  onSliceClick?: (dataPoint: ChartDataPoint, index: number) => void;
  showTooltip: (x: number, y: number, content: React.ReactNode) => void;
  hideTooltip: () => void;
  views?: any;
}

// Defines the PieChart functional component, which renders either a pie or a donut chart using the provided data points, dimensions, and configuration, including interactivity and animation.
export const PieChart: React.FC<PieChartProps> = ({
  dataPoints,
  width,
  height,
  animationProgress,
  isDonut = false,
  label,
  formatValue = (value) => value.toLocaleString('en-US'),
  onSliceClick,
  showTooltip,
  hideTooltip,
  views,
}) => {
  const { getColor } = useTheme();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const center = { x: width / 2, y: height / 2 };
  const radius = Math.max(0, Math.min(width, height) / 2 - 8);
  const innerRadius = isDonut ? radius * 0.64 : 0;

  // `index` always refers to the array the caller passed, even while other
  // slices are hidden from the legend.
  const visible = dataPoints
    .map((point, index) => ({ point, index }))
    .filter(({ point }) => !(point as any).hidden && point.value > 0);
  const total = visible.reduce((sum, { point }) => sum + point.value, 0);

  let angle = START_ANGLE;
  const slices = visible.map(({ point, index }) => {
    const share = point.value / total;
    const start = angle;
    const end = start + share * FULL_TURN * animationProgress;
    angle = end;
    const middle = (start + end) / 2;
    const labelRadius = isDonut ? (radius + innerRadius) / 2 : radius * 0.68;
    return {
      point,
      index,
      share,
      color: getColor(
        point.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]
      ),
      path: getSlicePath(center, radius, innerRadius, start, end),
      labelX: center.x + Math.cos(middle) * labelRadius,
      labelY: center.y + Math.sin(middle) * labelRadius,
    };
  });

  const formatShare = (share: number) => `${(share * 100).toFixed(1)}%`;
  const sliceProps = toSvgProps(getColor, PieSliceStyles, views?.pie);
  const labelProps = toSvgProps(getColor, AxisLabelStyles, views?.axisLabel);

  const activate = (slice: (typeof slices)[number]) => {
    setActiveIndex(slice.index);
    showTooltip(
      slice.labelX,
      slice.labelY,
      <ChartTooltipContent
        rows={[
          {
            name: slice.point.label,
            color: slice.color,
            value: formatValue(slice.point.value),
            detail: formatShare(slice.share),
          },
        ]}
      />
    );
  };
  const clearActive = () => {
    setActiveIndex(null);
    hideTooltip();
  };

  return (
    <>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="100%"
        role="group"
        aria-label={label}
        onMouseLeave={clearActive}
        style={{ position: 'absolute', inset: 0, display: 'block' }}
      >
        {total === 0 && (
          <path
            data-chart-part="empty"
            d={getSlicePath(center, radius, innerRadius, 0, FULL_TURN)}
            fill={getColor('color-gray-200')}
            fillRule="evenodd"
          />
        )}
        {slices.map((slice) => (
          <path
            key={slice.index}
            data-chart-part="slice"
            d={slice.path}
            fill={slice.color}
            fillRule="evenodd"
            {...sliceProps}
            opacity={
              activeIndex === null || activeIndex === slice.index ? 1 : 0.45
            }
            role={onSliceClick ? 'button' : 'img'}
            aria-label={`${slice.point.label}: ${formatValue(
              slice.point.value
            )} (${formatShare(slice.share)})`}
            tabIndex={0}
            cursor={onSliceClick ? 'pointer' : 'default'}
            onMouseEnter={() => activate(slice)}
            onFocus={() => activate(slice)}
            onBlur={clearActive}
            onClick={() => onSliceClick?.(slice.point, slice.index)}
            onKeyDown={(event) => {
              if (!onSliceClick) return;
              if (event.key !== 'Enter' && event.key !== ' ') return;
              event.preventDefault();
              onSliceClick(slice.point, slice.index);
            }}
          />
        ))}
        {animationProgress === 1 &&
          radius - innerRadius >= MIN_LABELLED_THICKNESS &&
          slices
            .filter((slice) => slice.share >= MIN_LABELLED_SHARE)
            .map((slice) => (
              <text
                key={`label-${slice.index}`}
                x={slice.labelX}
                y={slice.labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#fff"
                fontSize={12}
                fontWeight={600}
                pointerEvents="none"
                paintOrder="stroke"
                stroke="rgba(0, 0, 0, 0.35)"
                strokeWidth={2}
              >
                {`${Math.round(slice.share * 100)}%`}
              </text>
            ))}
        {isDonut && (
          <g pointerEvents="none" textAnchor="middle">
            <text x={center.x} y={center.y - 10} {...labelProps}>
              Total
            </text>
            <text
              x={center.x}
              y={center.y + 14}
              fontSize={22}
              fontWeight={600}
              fill={getColor('color-gray-900')}
            >
              {formatValue(total)}
            </text>
          </g>
        )}
      </svg>
      <ChartDataTable
        caption={label ?? 'Chart data'}
        columns={['Value', 'Share']}
        rows={slices.map((slice) => ({
          label: slice.point.label,
          values: [formatValue(slice.point.value), formatShare(slice.share)],
        }))}
      />
    </>
  );
};
