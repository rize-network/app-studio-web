import React from 'react';
import { View, type ViewProps } from 'app-studio';
import { Text } from 'app-studio';
import { Horizontal } from 'app-studio';
import { Center } from 'app-studio';
import { Loader } from '../../Loader/Loader';
import { ChartProps } from './Chart.props';
import { useChartState } from './Chart.state';
import {
  ChartContainerStyles,
  ChartTitleStyles,
  ChartLegendStyles,
  LegendItemStyles,
  LegendColorStyles,
  LegendTextStyles,
  LoadingOverlayStyles,
  ErrorOverlayStyles,
  NoDataOverlayStyles,
} from './Chart.style';
import { BarChart } from './BarChart';
import { LineChart } from './LineChart';
import { PieChart } from './PieChart';
import { ChartTooltip } from './ChartTooltip';
import { FALLBACK_CHART_WIDTH } from './Chart.geometry';
// React Native draws its own charts from plain views and sizes them by number.
const IS_REACT_NATIVE =
  typeof navigator !== 'undefined' && navigator.product === 'ReactNative';
const NATIVE_CHART_HEIGHT = 200;

const isPixels = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

// Defines the main ChartView functional component, responsible for rendering different chart types, legends, and various status indicators based on its provided properties.
export const ChartView: React.FC<ChartProps> = ({
  type,
  data,
  dataPoints,
  title,
  showLegend,
  legendPosition = 'bottom',
  showGrid = true,
  showTooltips = true,
  animated = true,
  animationDuration = 500,
  disableMotion,
  responsive = true,
  aspectRatio = 16 / 9,
  width: propWidth,
  height: propHeight,
  formatValue,
  views,
  onDataPointClick,
  onSeriesClick,
  isLoading = false,
  error,
  noData,
  loadingIndicator,
  errorIndicator,
  noDataIndicator,
  'aria-label': ariaLabel,
  ...props
}) => {
  // Destructures state variables and utility functions from the `useChartState` hook, managing animation progress, tooltip visibility, the measured plot size, and processed data for the chart.
  const {
    animationProgress,
    tooltip,
    plotRef,
    plotSize,
    processedData: chartData,
    showTooltip: showTooltipState,
    hideTooltip: hideTooltipState,
    toggleSeries,
  } = useChartState({
    data,
    dataPoints,
    animated,
    animationDuration,
    showTooltips,
    disableMotion,
  });
  const effectiveAriaLabel =
    ariaLabel ?? (typeof title === 'string' ? title : 'Chart');

  // Numbers size the plot itself. Anything else is a CSS length for the whole
  // chart, and the plot then follows the space that is left.
  const fixedWidth = isPixels(propWidth)
    ? propWidth
    : responsive
    ? undefined
    : FALLBACK_CHART_WIDTH;
  const fixedHeight = isPixels(propHeight)
    ? propHeight
    : !responsive && fixedWidth
    ? fixedWidth / aspectRatio
    : undefined;
  const width = fixedWidth ?? plotSize?.width ?? FALLBACK_CHART_WIDTH;
  const height =
    fixedHeight ??
    (IS_REACT_NATIVE
      ? NATIVE_CHART_HEIGHT
      : plotSize?.height ?? Math.round(width / aspectRatio));
  const plotSizeProps: ViewProps = IS_REACT_NATIVE
    ? { flex: 1 }
    : {
        // Fills a parent with a height; otherwise the ratio gives it one.
        flex: fixedHeight ? '0 0 auto' : '1 1 auto',
        minHeight: fixedHeight ? undefined : '80px',
        minWidth: 0,
        width: fixedWidth ? `${fixedWidth}px` : '100%',
        maxWidth: '100%',
        height: fixedHeight ? `${fixedHeight}px` : undefined,
        style: fixedHeight ? undefined : { aspectRatio },
      };
  const containerSizeProps: ViewProps = {
    ...(typeof propWidth === 'string' ? { width: propWidth } : null),
    ...(typeof propHeight === 'string' ? { height: propHeight } : null),
  };

  const isRound = type === 'pie' || type === 'donut';
  const isSideLegend = legendPosition === 'left' || legendPosition === 'right';
  // A utility function to render the chart legend, which displays color-coded labels for data series or points and supports interactive toggling of series visibility.
  const renderLegend = () => {
    if (!chartData) return null;
    const items: any[] = Array.isArray(chartData)
      ? chartData
      : chartData.series;
    // One series is already named by the title.
    if (!(showLegend ?? items.length > 1) || items.length === 0) return null;
    return (
      <Horizontal
        {...ChartLegendStyles}
        {...(isSideLegend
          ? { flexDirection: 'column', flexWrap: 'nowrap', flexShrink: 0 }
          : null)}
        {...views?.legend}
      >
        {items.map((item: any, index: number) => {
          const isHidden = item.hidden;
          const label = item.name || item.label;
          return (
            <View
              key={`legend-${index}`}
              as="button"
              type="button"
              aria-pressed={!isHidden}
              {...LegendItemStyles}
              onClick={() => toggleSeries(label)}
              opacity={isHidden ? 0.5 : 1}
              {...views?.legendItem}
            >
              <View backgroundColor={item.color} {...LegendColorStyles} />
              <Text
                {...LegendTextStyles}
                textDecoration={isHidden ? 'line-through' : 'none'}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </Horizontal>
    );
  };
  const renderChart = () => {
    if (!chartData) return null;
    const shared = {
      width,
      height,
      animationProgress,
      label: effectiveAriaLabel,
      formatValue,
      showTooltip: showTooltipState,
      hideTooltip: hideTooltipState,
      views,
    };
    if (isRound) {
      return Array.isArray(chartData) ? (
        <PieChart
          {...shared}
          dataPoints={chartData}
          isDonut={type === 'donut'}
          onSliceClick={onDataPointClick}
        />
      ) : null;
    }
    if (Array.isArray(chartData)) return null;
    return type === 'bar' ? (
      <BarChart
        {...shared}
        data={chartData}
        showGrid={showGrid}
        onBarClick={onSeriesClick}
      />
    ) : (
      <LineChart
        {...shared}
        data={chartData}
        filled={type === 'area'}
        showGrid={showGrid}
        onPointClick={onSeriesClick}
      />
    );
  };
  const renderLoadingIndicator = () => {
    if (!isLoading) return null;
    return (
      <View {...LoadingOverlayStyles} {...views?.loadingOverlay}>
        {loadingIndicator || (
          <Center>
            <Loader size="lg" />
          </Center>
        )}
      </View>
    );
  };
  const renderErrorIndicator = () => {
    if (!error) return null;
    return (
      <View {...ErrorOverlayStyles} {...views?.errorOverlay}>
        {errorIndicator || (
          <Text fontWeight="medium">
            {typeof error === 'string' ? error : 'An error occurred'}
          </Text>
        )}
      </View>
    );
  };
  const renderNoDataIndicator = () => {
    if (!noData) return null;
    return (
      <View {...NoDataOverlayStyles} {...views?.noDataOverlay}>
        {noDataIndicator || (
          <Text>
            {typeof noData === 'string' ? noData : 'No data available'}
          </Text>
        )}
      </View>
    );
  };
  const showChartContent = !error && !isLoading && !noData;
  const legend = showChartContent ? renderLegend() : null;
  const legendFirst = legendPosition === 'top' || legendPosition === 'left';
  const plot = (
    <View
      ref={plotRef}
      position="relative"
      {...plotSizeProps}
      {...views?.chart}
    >
      {showChartContent && renderChart()}
      {renderLoadingIndicator()}
      {renderErrorIndicator()}
      {renderNoDataIndicator()}
      <ChartTooltip
        visible={showTooltips && tooltip.visible}
        x={tooltip.x}
        y={tooltip.y}
        content={tooltip.content}
        views={views}
      />
    </View>
  );
  return (
    <View
      role="region"
      aria-label={effectiveAriaLabel}
      aria-busy={isLoading}
      {...ChartContainerStyles}
      {...containerSizeProps}
      {...views?.container}
      {...props}
    >
      {title && <Text {...ChartTitleStyles}>{title}</Text>}
      {isSideLegend ? (
        <Horizontal
          flex="1 1 auto"
          minHeight={0}
          width="100%"
          gap="24px"
          alignItems="center"
        >
          {legendFirst && legend}
          {plot}
          {!legendFirst && legend}
        </Horizontal>
      ) : (
        <>
          {legendFirst && legend}
          {plot}
          {!legendFirst && legend}
        </>
      )}
    </View>
  );
};
