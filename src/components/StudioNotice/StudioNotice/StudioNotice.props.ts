import type React from 'react';
import type { ViewProps } from 'app-studio';

export interface StudioNoticeAction {
  label: string;
  onClick: () => void;
  ariaLabel?: string;
  isDisabled?: boolean;
}

export type StudioNoticeTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export type StudioNoticePlacement =
  | 'bottom-center'
  | 'bottom-left'
  | 'bottom-right'
  | 'top-center'
  | 'inline';

export interface StudioNoticeProps extends Omit<ViewProps, 'children'> {
  isOpen: boolean;
  message: React.ReactNode;
  description?: React.ReactNode;
  tone?: StudioNoticeTone;
  primaryAction?: StudioNoticeAction;
  secondaryAction?: StudioNoticeAction;
  /** Auto-dismiss delay in ms. Pass `null` or `0` to keep the notice open. Default: `6000`. */
  duration?: number | null;
  onDismiss?: () => void;
  isDismissible?: boolean;
  dismissLabel?: string;
  /** Pause the auto-dismiss timer while hovered or focused. Default: `true`. */
  pauseOnHover?: boolean;
  placement?: StudioNoticePlacement;
  disableMotion?: boolean;
  views?: {
    container?: ViewProps;
    content?: ViewProps;
    actions?: ViewProps;
    dismissButton?: ViewProps;
  };
}
