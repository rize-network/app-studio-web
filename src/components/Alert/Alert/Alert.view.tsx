/**
 * Alert View Component
 *
 * Renders an alert with various styles and states according to the design guidelines.
 */

import React, { useMemo } from 'react';
import { View, useTheme, Text, Vertical, Horizontal } from 'app-studio';
import {
  WarningIcon,
  InfoIcon,
  ErrorIcon,
  SuccessIcon,
} from '../../Icon/FixedIcons';
import { AlertProps } from './Alert.props';
import { getThemes } from './Alert.style';
import { Variant } from './Alert.type';
import { mergeDesignSystemViews } from 'src/design-system/theme';
import {
  OVERLAY_MOTION,
  useComponentMotion,
} from 'src/design-system/motion';

const defaultRoles: Record<Variant, AlertProps['role']> = {
  default: 'alert',
  info: 'status',
  success: 'status',
  error: 'alert',
  warning: 'alert',
};

const ALERT_ICON_ENTER = {
  from: { opacity: 0, scale: 0.84 },
  duration: 'fast' as const,
  ease: 'spring' as const,
};

/**
 * Alert component that displays important messages to users
 */
export const AlertView = React.memo(
  ({
    icon,
    title = '',
    views: instanceViews,
    themeViews,
    description = '',
    variant = 'default',
    themeMode: elementMode,
    animated = true,
    disableMotion = false,
    children,
    ...props
  }: AlertProps & { themeViews?: AlertProps['views'] }) => {
    const { themeMode } = useTheme();
    const { reduced, transition } = useComponentMotion(disableMotion);
    const currentThemeMode = elementMode || themeMode;
    const themes = useMemo(
      () => getThemes(currentThemeMode),
      [currentThemeMode]
    );
    const palette = themes[variant];
    const views = themeViews
      ? mergeDesignSystemViews(
          themeViews,
          {
            container: palette.container,
            title: palette.content,
            description: palette.content,
            icon: palette.icon,
          },
          instanceViews
        )
      : instanceViews;
    // The icon's colour, from the theme: set on its wrapper (below), which the SVG inherits.
    const iconColor = views?.icon?.color ?? palette.icon.color;
    // Select the appropriate icon based on the variant
    const getIcon = () => {
      if (icon) return icon;

      const iconProps = {
        size: 20,
        // The wrapper sets the CSS colour from the token; the SVG strokes it as currentColor, which every
        // engine paints (Lightpanda does not resolve var() inside the stroke attribute).
        color: 'currentColor',
      };

      switch (variant) {
        case 'info':
          return <InfoIcon {...iconProps} />;
        case 'success':
          return <SuccessIcon {...iconProps} />;
        case 'error':
          return <ErrorIcon {...iconProps} />;
        case 'warning':
        default:
          return <WarningIcon {...iconProps} />;
      }
    };

    const shouldAnimate = animated && !reduced;

    return (
      <Horizontal
        role={defaultRoles[variant]}
        // Layout properties
        gap={12}
        padding="12px 16px"
        flexWrap="nowrap"
        alignItems="flex-start"
        // Visual properties
        borderRadius="8px" // Consistent with design system (rounded-md)
        borderWidth="1px"
        borderStyle="solid"
        borderColor={palette.container.borderColor}
        backgroundColor={palette.container.backgroundColor}
        boxShadow={palette.container.boxShadow}
        // Animation
        enter={shouldAnimate ? OVERLAY_MOTION.feedbackEnter : undefined}
        transition={transition('fast')}
        // Apply custom container styles and any other props
        {...views?.container}
        {...props}
      >
        {/* Icon */}
        <View
          alignSelf="flex-start"
          marginTop="2px"
          color={iconColor}
          enter={shouldAnimate ? ALERT_ICON_ENTER : undefined}
          {...views?.icon}
        >
          {getIcon()}
        </View>

        {/* Content */}
        <Vertical gap={4}>
          {title ? (
            <Text
              fontSize="14px"
              fontWeight="600"
              lineHeight="20px"
              color={palette.content.color}
              {...views?.title}
            >
              {title}
            </Text>
          ) : null}
          <Text
            fontSize="12px"
            fontWeight="400"
            lineHeight="16px"
            color={palette.content.color}
            {...views?.description}
          >
            {description || children}
          </Text>
        </Vertical>
      </Horizontal>
    );
  }
);
