import React from 'react';
import { Horizontal, View, Text, useInView, useTheme } from 'app-studio';
import { StatusIndicatorProps } from './StatusIndicator.props';
import { getThemes } from './StatusIndicator.style';
import {
  OVERLAY_MOTION,
  useComponentMotion,
} from '../../../design-system/motion';
// Defines the functional component responsible for rendering the Status Indicator UI.
export const StatusIndicatorView = ({
  // Represents the text label displayed alongside the status indicator.
  label,
  // Specifies the current status of the indicator, influencing its visual styling. Defaults to 'default'.
  status = 'default',
  // An object allowing custom styling or overriding default view properties for various parts of the indicator.
  views,
  // Allows overriding the theme mode specifically for this indicator, separate from the global theme.
  themeMode: elementMode,
  // Controls gentle loop="pulse" indicator animation (defaults to true for active statuses).
  pulse,
  // Controls optional subtle entrance animation when mounted.
  animated = false,
  // Disables pulse and entrance animations when true.
  disableMotion = false,
  // Gathers any additional HTML attributes or props passed to the component's root element.
  ...props
}: StatusIndicatorProps) => {
  // Retrieves the current global theme mode from the application's theme context.
  const { themeMode } = useTheme();
  const { paused, reduced } = useComponentMotion(disableMotion);
  const { ref, inView } = useInView({ once: false, threshold: 0 });
  // Determines the effective theme mode for the indicator, preferring `elementMode` if provided, otherwise using the global `themeMode`.
  const currentThemeMode = elementMode || themeMode;
  // Fetches the specific styling themes based on the resolved `currentThemeMode` for the indicator's elements.
  const themes = getThemes(currentThemeMode);
  const shouldPulse =
    (pulse !== undefined ? pulse : status !== 'default') && !reduced;

  return (
    <Horizontal
      ref={ref as any}
      alignItems="center"
      gap={8}
      // `status` is the ARIA role this component actually is; the previous
      // "status-indicator" was not a role and failed axe's aria-roles rule
      // (critical) on every consumer screen.
      role="status"
      enter={animated && !reduced ? OVERLAY_MOTION.feedbackEnter : undefined}
      {...views?.container}
      {...props}
    >
      <View
        // Decoration: the label carries the meaning, the dot repeats it in
        // color. `data-role` keeps the styling/test hook without entering
        // the accessibility tree.
        data-role="status-dot"
        aria-hidden="true"
        width="8px"
        height="8px"
        borderRadius="50%"
        loop={shouldPulse ? 'pulse' : undefined}
        loopPaused={shouldPulse ? paused || !inView : undefined}
        {...themes[status].indicator}
        {...views?.indicator}
      />
      {label && (
        <Text
          data-role="status-label"
          fontSize="14px"
          lineHeight="20px"
          {...themes[status].label}
          {...views?.label}
        >
          {label}
        </Text>
      )}
    </Horizontal>
  );
};
