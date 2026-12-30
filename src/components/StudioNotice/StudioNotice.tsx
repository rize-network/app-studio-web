import React from 'react';
import { StudioNoticeView } from './StudioNotice/StudioNotice.view';
import type { StudioNoticeProps } from './StudioNotice/StudioNotice.props';

export const StudioNotice: React.FC<StudioNoticeProps> = (props) => (
  <StudioNoticeView {...props} />
);

export type {
  StudioNoticeAction,
  StudioNoticePlacement,
  StudioNoticeProps,
  StudioNoticeTone,
} from './StudioNotice/StudioNotice.props';
