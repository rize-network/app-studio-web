import React, { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { View, Text, Vertical, Horizontal, useTheme } from 'app-studio';
import { AlertProps } from './Alert.props';
import { getThemes } from './Alert.style';
import { mergeDesignSystemViews } from 'src/design-system/theme';

export const AlertView = React.memo(
  ({
    icon,
    title = '',
    views: instanceViews,
    themeViews,
    description = '',
    variant = 'default',
    themeMode: elementMode,
    children,
    ...props
  }: AlertProps & { themeViews?: AlertProps['views'] }) => {
    const { themeMode } = useTheme();
    const currentThemeMode = elementMode || themeMode;
    const themes = useMemo(
      () => getThemes(currentThemeMode),
      [currentThemeMode]
    );
    const palette = themes[variant];
    const { backgroundColor, borderColor } = palette.container;
    const views = themeViews
      ? mergeDesignSystemViews(
          themeViews,
          {
            container: { backgroundColor, borderColor },
            title: palette.content,
            description: palette.content,
            icon: palette.icon,
          },
          instanceViews
        )
      : instanceViews;

    const urgent = variant === 'error' || variant === 'warning';
    const androidLiveTitle = Platform.OS === 'android' && urgent && !!title;
    const [androidTitleReady, setAndroidTitleReady] = useState(false);
    const liveRegion = urgent ? 'assertive' : 'polite';

    useEffect(() => {
      if (!androidLiveTitle || androidTitleReady) return;
      // TalkBack announces changes in an existing live region. Mount it before
      // exposing the title so each new alert can announce the same message.
      const timer = setTimeout(() => setAndroidTitleReady(true), 100);
      return () => clearTimeout(timer);
    }, [androidLiveTitle, androidTitleReady]);

    useEffect(() => {
      if (urgent && title && Platform.OS === 'ios') {
        // Let VoiceOver finish the announcement from the activating control.
        AccessibilityInfo.announceForAccessibilityWithOptions(title, {
          queue: true,
        });
      }
    }, [title, urgent]);

    return (
      <Horizontal
        accessibilityRole={urgent ? 'alert' : undefined}
        accessibilityLiveRegion={androidLiveTitle ? undefined : liveRegion}
        gap={12}
        padding={12}
        flexWrap="nowrap"
        alignItems="flex-start"
        borderRadius={8}
        borderWidth={1}
        borderStyle="solid"
        borderColor={borderColor}
        backgroundColor={backgroundColor}
        {...views?.container}
        {...props}
      >
        {icon && (
          <View alignSelf="flex-start" marginTop={2} {...views?.icon}>
            {icon}
          </View>
        )}
        <Vertical gap={4}>
          {title ? (
            <Text
              fontSize={14}
              fontWeight="600"
              lineHeight={20}
              color={palette.content.color}
              {...(androidLiveTitle && {
                accessibilityLiveRegion: 'assertive' as const,
                accessibilityLabel: androidTitleReady ? title : '',
              })}
              {...views?.title}
            >
              {title}
            </Text>
          ) : null}
          <Text
            fontSize={12}
            fontWeight="400"
            lineHeight={16}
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
