import type React from 'react';
import type { ViewProps } from 'app-studio';

export interface JustifiedMediaItem {
  id: string;
  src: string;
  alt?: string;
  title?: string;
  caption?: string;
  type?: 'image' | 'video';
  poster?: string;
  /** Natural width (used to compute aspect ratio when `aspectRatio` is omitted). */
  width?: number;
  /** Natural height (used to compute aspect ratio when `aspectRatio` is omitted). */
  height?: number;
  /** Explicit width/height ratio (e.g. `16 / 9`). */
  aspectRatio?: number;
  badge?: React.ReactNode;
}

export interface JustifiedMediaTileLayout {
  item: JustifiedMediaItem;
  index: number;
  width: number;
  height: number;
  aspectRatio: number;
}

export interface JustifiedMediaRow {
  tiles: JustifiedMediaTileLayout[];
  height: number;
  isLastRow: boolean;
}

export interface JustifiedMediaGridProps extends Omit<ViewProps, 'children'> {
  items: JustifiedMediaItem[];
  targetRowHeight?: number;
  minRowHeight?: number;
  maxRowHeight?: number;
  gap?: number;
  tileRadius?: number;
  lastRowBehavior?: 'left' | 'justify' | 'center';
  /** Fallback width for SSR or before first ResizeObserver / onLayout measurement. */
  initialWidth?: number;
  label?: string;
  onItemPress?: (item: JustifiedMediaItem, index: number) => void;
  renderItem?: (
    item: JustifiedMediaItem,
    index: number,
    layout: JustifiedMediaTileLayout
  ) => React.ReactNode;
  renderOverlay?: (item: JustifiedMediaItem, index: number) => React.ReactNode;
  emptyState?: React.ReactNode;
  views?: {
    container?: ViewProps;
    row?: ViewProps;
    tile?: ViewProps;
  };
}
