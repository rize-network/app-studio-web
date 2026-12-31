import type {
  JustifiedMediaItem,
  JustifiedMediaRow,
  JustifiedMediaTileLayout,
} from './JustifiedMediaGrid.props';

export interface JustifiedLayoutOptions {
  containerWidth: number;
  targetRowHeight?: number;
  minRowHeight?: number;
  maxRowHeight?: number;
  gap?: number;
  lastRowBehavior?: 'left' | 'justify' | 'center';
}

const DEFAULT_ASPECT_RATIO = 4 / 3;
const MIN_ASPECT_RATIO = 0.25;
const MAX_ASPECT_RATIO = 4;

export function resolveItemAspectRatio(item: JustifiedMediaItem): number {
  let ratio = DEFAULT_ASPECT_RATIO;
  if (
    typeof item.aspectRatio === 'number' &&
    Number.isFinite(item.aspectRatio) &&
    item.aspectRatio > 0
  ) {
    ratio = item.aspectRatio;
  } else if (
    typeof item.width === 'number' &&
    typeof item.height === 'number' &&
    Number.isFinite(item.width) &&
    Number.isFinite(item.height) &&
    item.width > 0 &&
    item.height > 0
  ) {
    ratio = item.width / item.height;
  }
  return Math.min(MAX_ASPECT_RATIO, Math.max(MIN_ASPECT_RATIO, ratio));
}

export function computeJustifiedMediaRows(
  items: JustifiedMediaItem[],
  options: JustifiedLayoutOptions
): JustifiedMediaRow[] {
  const {
    containerWidth,
    targetRowHeight = 200,
    minRowHeight = 120,
    maxRowHeight = 360,
    gap = 8,
    lastRowBehavior = 'left',
  } = options;

  if (
    !items.length ||
    !Number.isFinite(containerWidth) ||
    containerWidth <= 0
  ) {
    return [];
  }

  const safeTarget = Math.max(1, targetRowHeight);
  const safeMin = Math.max(1, Math.min(minRowHeight, maxRowHeight));
  const safeMax = Math.max(safeMin, maxRowHeight);
  const safeGap = Math.max(0, gap);

  const rows: JustifiedMediaRow[] = [];
  let pending: Array<{
    item: JustifiedMediaItem;
    index: number;
    aspectRatio: number;
  }> = [];
  let pendingRatioSum = 0;

  const flush = (isLastRow: boolean) => {
    if (!pending.length) return;
    const totalGap = safeGap * (pending.length - 1);
    const available = Math.max(1, containerWidth - totalGap);
    const rawJustifiedHeight = available / pendingRatioSum;

    let rowHeight: number;
    if (isLastRow && lastRowBehavior !== 'justify') {
      rowHeight = Math.min(
        safeMax,
        Math.max(safeMin, Math.min(safeTarget, rawJustifiedHeight))
      );
    } else {
      rowHeight = Math.min(safeMax, Math.max(safeMin, rawJustifiedHeight));
    }

    const tiles: JustifiedMediaTileLayout[] = pending.map((entry) => ({
      item: entry.item,
      index: entry.index,
      aspectRatio: entry.aspectRatio,
      width:
        isLastRow && lastRowBehavior !== 'justify'
          ? entry.aspectRatio * rowHeight
          : (entry.aspectRatio / pendingRatioSum) * available,
      height: rowHeight,
    }));

    rows.push({
      tiles,
      height: rowHeight,
      isLastRow,
    });
    pending = [];
    pendingRatioSum = 0;
  };

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const aspectRatio = resolveItemAspectRatio(item);
    pending.push({ item, index: i, aspectRatio });
    pendingRatioSum += aspectRatio;

    const totalGap = safeGap * (pending.length - 1);
    const rowWidthAtTarget = pendingRatioSum * safeTarget + totalGap;
    if (rowWidthAtTarget >= containerWidth) {
      flush(false);
    }
  }

  flush(true);
  return rows;
}
