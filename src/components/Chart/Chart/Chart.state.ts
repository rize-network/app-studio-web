import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ChartData, ChartDataPoint } from './Chart.type';
import { DEFAULT_COLORS } from './Chart.style';
import { useComponentMotion } from '../../../design-system/motion';

const useIsomorphicLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

const easeOut = (progress: number) => 1 - Math.pow(1 - progress, 3);

export interface ChartStateProps {
  data?: ChartData;
  dataPoints?: ChartDataPoint[];
  animated?: boolean;
  animationDuration?: number;
  showTooltips?: boolean;
  disableMotion?: boolean;
}
// This file defines the `ChartStateProps` interface and implements the `useChartState` custom hook. This hook centralizes all state management and derived logic for the Chart component, including animation progress, tooltip visibility and positioning, data processing, and user interaction handlers for series toggling, offering a comprehensive and reusable state layer.
export const useChartState = ({
  data,
  dataPoints,
  animated = true,
  animationDuration = 500,
  showTooltips = true,
  disableMotion,
}: ChartStateProps) => {
  const { reduced } = useComponentMotion(disableMotion);
  const shouldAnimate = animated && !reduced && animationDuration > 0;
  const [animationProgress, setAnimationProgress] = useState(
    shouldAnimate ? 0 : 1
  );
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    content: ReactNode;
  }>({
    visible: false,
    x: 0,
    y: 0,
    content: null,
  });
  const plotRef = useRef<HTMLDivElement>(null);
  const [plotSize, setPlotSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    if (!shouldAnimate) {
      setAnimationProgress(1);
      return;
    }
    let frame = 0;
    const startTime = Date.now();
    const animate = () => {
      const progress = Math.min(
        (Date.now() - startTime) / animationDuration,
        1
      );
      setAnimationProgress(easeOut(progress));
      if (progress < 1) frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [shouldAnimate, animationDuration]);

  // The plot draws in real pixels, so text and strokes keep their size at any
  // width. React Native renders its own charts and has nothing to observe.
  useIsomorphicLayoutEffect(() => {
    const plot = plotRef.current;
    if (!plot || typeof plot.getBoundingClientRect !== 'function') return;
    const measure = () => {
      const width = Math.round(plot.clientWidth);
      const height = Math.round(plot.clientHeight);
      if (width <= 0 || height <= 0) return;
      setPlotSize((current) =>
        current?.width === width && current.height === height
          ? current
          : { width, height }
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(plot);
    return () => observer.disconnect();
  }, []);

  const [hiddenSeries, setHiddenSeries] = useState<Set<string>>(new Set());
  const toggleSeries = useCallback((seriesName: string) => {
    setHiddenSeries((prev) => {
      const next = new Set(prev);
      if (next.has(seriesName)) {
        next.delete(seriesName);
      } else {
        next.add(seriesName);
      }
      return next;
    });
  }, []);

  const processedData = useMemo(() => {
    if (data) {
      return {
        ...data,
        series: data.series.map((series, index) => ({
          ...series,
          color: series.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
          hidden: hiddenSeries.has(series.name),
        })),
      };
    }
    if (dataPoints) {
      return dataPoints.map((point, index) => ({
        ...point,
        color: point.color || DEFAULT_COLORS[index % DEFAULT_COLORS.length],
        hidden: hiddenSeries.has(point.label),
      }));
    }
    return null;
  }, [data, dataPoints, hiddenSeries]);

  const showTooltip = useCallback(
    (x: number, y: number, content: ReactNode) => {
      if (!showTooltips) return;
      setTooltip({ visible: true, x, y, content });
    },
    [showTooltips]
  );
  const hideTooltip = useCallback(() => {
    setTooltip((prev) => (prev.visible ? { ...prev, visible: false } : prev));
  }, []);

  return {
    animationProgress,
    tooltip,
    plotRef,
    plotSize,
    processedData,
    showTooltip,
    hideTooltip,
    toggleSeries,
  };
};
