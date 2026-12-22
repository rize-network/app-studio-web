import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Horizontal, Text, Vertical, View, ViewProps } from 'app-studio';
import { TooltipStyles } from './Chart.style';

const useIsomorphicLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

const TOOLTIP_OFFSET = 12;

interface ChartTooltipProps {
  visible: boolean;
  // Position of the hovered mark, in pixels from the top left of the plot.
  x: number;
  y: number;
  content: React.ReactNode;
  views?: {
    tooltip?: ViewProps;
  };
}
// This is the functional component definition for ChartTooltip, which conditionally renders an interactive tooltip based on its `visible` prop and dynamically positions itself relative to provided coordinates, ensuring it stays inside the plot.
export const ChartTooltip: React.FC<ChartTooltipProps> = ({
  visible,
  x,
  y,
  content,
  views,
}) => {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ left: x, top: y });
  useIsomorphicLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    if (!visible || !tooltip) return;
    if (typeof tooltip.getBoundingClientRect !== 'function') return;
    const plotWidth = tooltip.offsetParent?.clientWidth ?? 0;
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;

    // Beside the mark, on the side that has room, so it never covers the value
    // it describes.
    const right = x + TOOLTIP_OFFSET;
    const left = x - TOOLTIP_OFFSET - width;
    const fitsRight = !plotWidth || right + width <= plotWidth;
    setPosition({
      left: fitsRight ? right : Math.max(0, left),
      top: Math.max(0, y - height / 2),
    });
  }, [visible, x, y, content]);
  if (!visible) return null;
  return (
    <View
      ref={tooltipRef}
      role="status"
      {...TooltipStyles}
      left={`${position.left}px`}
      top={`${position.top}px`}
      {...views?.tooltip}
    >
      {content}
    </View>
  );
};

export interface ChartTooltipRow {
  name: string;
  value: string;
  detail?: string;
  color?: string;
}

// The readout shown inside the tooltip: one title, then one line per series.
export const ChartTooltipContent: React.FC<{
  title?: string;
  rows: ChartTooltipRow[];
}> = ({ title, rows }) => (
  <Vertical gap={6}>
    {title && (
      <Text fontSize="12px" color="color-gray-500">
        {title}
      </Text>
    )}
    {rows.map((row, index) => (
      <Horizontal
        key={`${row.name}-${index}`}
        gap={8}
        alignItems="center"
        whiteSpace="nowrap"
      >
        <View
          width="10px"
          height="3px"
          borderRadius="2px"
          flexShrink={0}
          backgroundColor={row.color}
        />
        <Text fontWeight="600">{row.value}</Text>
        <Text color="color-gray-500">{row.name}</Text>
        {row.detail && <Text color="color-gray-500">{row.detail}</Text>}
      </Horizontal>
    ))}
  </Vertical>
);
