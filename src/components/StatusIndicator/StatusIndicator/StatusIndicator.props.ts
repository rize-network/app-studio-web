import { ViewProps } from 'app-studio';
import { Status, StatusIndicatorStyles } from './StatusIndicator.type';
export interface StatusIndicatorProps extends ViewProps {
  // Defines the optional text label to be displayed next to the status indicator.
  label?: string;
  // Specifies the current status of the item, which determines the indicator's visual representation (e.g., 'success', 'warning', 'error').
  status?: Status;
  // Provides an object to customize the styles of various sub-components within the StatusIndicator.
  views?: StatusIndicatorStyles;
  // Optional color override or semantic color name ('success' | 'error' | 'warning' | ...).
  color?: string;
  // Enables a gentle loop="pulse" indicator animation (defaults to true for active statuses, auto-paused offscreen and under reducedMotion).
  pulse?: boolean;
  // Enables an optional subtle entrance animation when mounted.
  animated?: boolean;
  // Disables pulse and entrance animations when true.
  disableMotion?: boolean;
  // Sets the theme mode for the component, allowing it to adapt to 'light' or 'dark' UI environments.
}
