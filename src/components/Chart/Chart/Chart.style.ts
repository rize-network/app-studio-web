import { ViewProps } from 'app-studio';
import { DEFAULT_CHART_COLORS } from './ChartColors';
import { INHERITED_FONT } from '../../../design-system/inheritFont';
// Exports the default color palette used for chart visualization.
export const DEFAULT_COLORS = DEFAULT_CHART_COLORS;
// Defines the base styles for the main chart container, ensuring it fills its parent and establishes a flex column layout.
export const ChartContainerStyles: ViewProps = {
  width: '100%',
  height: '100%',
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  gap: '16px',
};
// Specifies styles for the chart's main title, including font size, weight, and alignment.
export const ChartTitleStyles: ViewProps = {
  fontSize: '16px',
  fontWeight: '600',
  color: 'color-gray-900',
};
// Sets the display properties for the chart's legend, managing item layout and spacing.
export const ChartLegendStyles: ViewProps = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'flex-start',
  gap: '4px',
};
// Defines styles for individual items within the chart legend, including layout, padding, and hover effects.
export const LegendItemStyles: ViewProps = {
  display: 'flex',
  alignItems: 'center',
  padding: '4px 8px',
  borderRadius: '6px',
  // Resets the browser button, since app-studio needs no CSS reset.
  border: 'none',
  margin: 0,
  backgroundColor: 'transparent',
  fontFamily: INHERITED_FONT,
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, opacity 0.15s ease',
  _hover: {
    backgroundColor: 'color-gray-100',
  },
  _focusVisible: {
    outline: '2px solid',
    outlineColor: 'theme-primary',
    outlineOffset: '2px',
  },
};
// Specifies styles for the colored indicator preceding each legend item.
export const LegendColorStyles: ViewProps = {
  width: '10px',
  height: '10px',
  borderRadius: '3px',
  marginRight: '8px',
  flexShrink: 0,
};
// Defines the textual styles for legend item labels.
export const LegendTextStyles: ViewProps = {
  fontSize: '13px',
  fontWeight: '500',
  color: 'color-gray-600',
};
// Provides styling for the interactive tooltips displayed on hover, including positioning, background, and shadow.
export const TooltipStyles: ViewProps = {
  position: 'absolute',
  backgroundColor: 'color-white',
  padding: '10px 12px',
  borderRadius: '8px',
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'color-gray-200',
  fontSize: '13px',
  color: 'color-gray-900',
  pointerEvents: 'none',
  zIndex: 100,
};
// Defines styles for the grid lines within the chart, such as stroke color and pattern.
export const GridStyles: ViewProps = {
  stroke: 'color-gray-200',
  strokeWidth: '1px',
};
// Specifies styles for the chart's axes lines.
export const AxisStyles: ViewProps = {
  stroke: 'color-gray-300',
  strokeWidth: '1px',
};
// Defines styles for the labels displayed along the chart's axes.
export const AxisLabelStyles: ViewProps = {
  fontSize: '12px',
  fill: 'color-gray-500',
};
// Sets the visual styles for individual bars in a bar chart, including the radius of their data end.
export const BarStyles: ViewProps = {
  rx: '4px',
};
// Defines the visual properties for lines in a line chart, such as thickness and line caps.
export const LineStyles: ViewProps = {
  strokeWidth: '2px',
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};
// Defines the surface under the line of an area chart. Its color follows the series.
export const AreaStyles: ViewProps = {};
// Specifies styles for data points on a line or scatter chart, including size and the ring that separates them from their line.
export const PointStyles: ViewProps = {
  r: '4px',
  strokeWidth: '2px',
  stroke: 'color-white',
};
// Defines styles for individual slices in a pie chart, including the gap between neighbours.
export const PieSliceStyles: ViewProps = {
  strokeWidth: '2px',
  stroke: 'color-white',
  style: { transition: 'opacity 0.15s ease', outlineOffset: 2 },
};
// Establishes a common base style for various chart overlays, providing positioning, background, and alignment.
export const OverlayBaseStyles: ViewProps = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: 'color-white-800',
  borderRadius: '4px',
  zIndex: 10,
  padding: '24px',
  textAlign: 'center',
};
// Applies styles for a loading indicator overlay, inheriting from `OverlayBaseStyles`.
export const LoadingOverlayStyles: ViewProps = {
  ...OverlayBaseStyles,
};
// Defines styles for an error message overlay, inheriting from `OverlayBaseStyles` and customizing colors for error display.
export const ErrorOverlayStyles: ViewProps = {
  ...OverlayBaseStyles,
  backgroundColor: 'rgba(254, 242, 242, 0.8)',
  color: 'color-red-600',
};
// Specifies styles for a 'no data' message overlay, inheriting from `OverlayBaseStyles` and customizing colors.
export const NoDataOverlayStyles: ViewProps = {
  ...OverlayBaseStyles,
  backgroundColor: 'rgba(249, 250, 251, 0.8)',
  color: 'color-gray-500',
};
