import React from 'react';
import { JustifiedMediaGridView } from './JustifiedMediaGrid/JustifiedMediaGrid.view';
import type { JustifiedMediaGridProps } from './JustifiedMediaGrid/JustifiedMediaGrid.props';

export const JustifiedMediaGrid: React.FC<JustifiedMediaGridProps> = (
  props
) => <JustifiedMediaGridView {...props} />;

export {
  computeJustifiedMediaRows,
  resolveItemAspectRatio,
} from './JustifiedMediaGrid/JustifiedMediaGrid.layout';
export type { JustifiedLayoutOptions } from './JustifiedMediaGrid/JustifiedMediaGrid.layout';
export type {
  JustifiedMediaGridProps,
  JustifiedMediaItem,
  JustifiedMediaRow,
  JustifiedMediaTileLayout,
} from './JustifiedMediaGrid/JustifiedMediaGrid.props';
