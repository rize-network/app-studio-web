import React, { useEffect } from 'react';
import { Pressable } from 'react-native';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { CloseIcon } from '../../Icon/FixedIcons';
import type {
  StudioNoticePlacement,
  StudioNoticeProps,
  StudioNoticeTone,
} from './StudioNotice.props';

const TONE_SURFACE: Record<
  StudioNoticeTone,
  {
    backgroundColor: string;
    borderColor: string;
    color: string;
    accent: string;
  }
> = {
  neutral: {
    backgroundColor: '#111827',
    borderColor: '#374151',
    color: '#f9fafb',
    accent: '#93c5fd',
  },
  info: {
    backgroundColor: '#0f172a',
    borderColor: '#3b82f6',
    color: '#eff6ff',
    accent: '#93c5fd',
  },
  success: {
    backgroundColor: '#052e16',
    borderColor: '#16a34a',
    color: '#f0fdf4',
    accent: '#86efac',
  },
  warning: {
    backgroundColor: '#422006',
    borderColor: '#d97706',
    color: '#fffbeb',
    accent: '#fcd34d',
  },
  error: {
    backgroundColor: '#450a0a',
    borderColor: '#dc2626',
    color: '#fef2f2',
    accent: '#fca5a5',
  },
};

const getPlacementProps = (
  placement: Exclude<StudioNoticePlacement, 'inline'>
) => {
  if (placement === 'top-center') {
    return { top: 16, left: 16, right: 16, alignItems: 'center' as const };
  }
  if (placement === 'bottom-left') {
    return {
      bottom: 16,
      left: 16,
      right: 16,
      alignItems: 'flex-start' as const,
    };
  }
  if (placement === 'bottom-right') {
    return { bottom: 16, left: 16, right: 16, alignItems: 'flex-end' as const };
  }
  return { bottom: 16, left: 16, right: 16, alignItems: 'center' as const };
};

export const StudioNoticeView: React.FC<StudioNoticeProps> = ({
  isOpen,
  message,
  description,
  tone = 'neutral',
  primaryAction,
  secondaryAction,
  duration = 6000,
  onDismiss,
  isDismissible = true,
  dismissLabel = 'Dismiss notice',
  placement = 'bottom-center',
  pauseOnHover: _pauseOnHover,
  disableMotion: _disableMotion,
  views,
  ...props
}) => {
  useEffect(() => {
    if (!isOpen || !onDismiss || !duration || duration <= 0) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);
    return () => {
      clearTimeout(timer);
    };
  }, [isOpen, onDismiss, duration]);

  if (!isOpen) {
    return null;
  }

  const palette = TONE_SURFACE[tone];
  const card = (
    <Horizontal
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'polite'}
      alignItems="center"
      gap={10}
      paddingVertical={8}
      paddingLeft={14}
      paddingRight={isDismissible && onDismiss ? 6 : 12}
      borderRadius={12}
      borderWidth={1}
      borderStyle="solid"
      backgroundColor={palette.backgroundColor}
      borderColor={palette.borderColor}
      maxWidth="100%"
      {...props}
      {...views?.container}
    >
      <Vertical flex={1} gap={2} {...views?.content}>
        {typeof message === 'string' || typeof message === 'number' ? (
          <Text color={palette.color} fontSize={14} fontWeight="500">
            {message}
          </Text>
        ) : (
          message
        )}
        {description != null &&
          (typeof description === 'string' ||
          typeof description === 'number' ? (
            <Text color={palette.color} opacity={0.8} fontSize={12}>
              {description}
            </Text>
          ) : (
            description
          ))}
      </Vertical>

      {(primaryAction || secondaryAction || (isDismissible && onDismiss)) && (
        <Horizontal alignItems="center" gap={6} {...views?.actions}>
          {secondaryAction && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                secondaryAction.ariaLabel ?? secondaryAction.label
              }
              disabled={secondaryAction.isDisabled}
              onPress={secondaryAction.onClick}
              style={{
                minHeight: 44,
                paddingHorizontal: 10,
                borderRadius: 8,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.22)',
                justifyContent: 'center',
                alignItems: 'center',
                opacity: secondaryAction.isDisabled ? 0.5 : 1,
              }}
            >
              <Text color={palette.color} fontSize={13} fontWeight="500">
                {secondaryAction.label}
              </Text>
            </Pressable>
          )}
          {primaryAction && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                primaryAction.ariaLabel ?? primaryAction.label
              }
              disabled={primaryAction.isDisabled}
              onPress={primaryAction.onClick}
              style={{
                minHeight: 44,
                paddingHorizontal: 12,
                borderRadius: 8,
                backgroundColor: palette.accent,
                justifyContent: 'center',
                alignItems: 'center',
                opacity: primaryAction.isDisabled ? 0.5 : 1,
              }}
            >
              <Text color="#0f172a" fontSize={13} fontWeight="600">
                {primaryAction.label}
              </Text>
            </Pressable>
          )}
          {isDismissible && onDismiss && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={dismissLabel}
              onPress={onDismiss}
              style={{
                minWidth: 44,
                minHeight: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <CloseIcon widthHeight={16} color={palette.color} />
            </Pressable>
          )}
        </Horizontal>
      )}
    </Horizontal>
  );

  if (placement === 'inline') {
    return card;
  }

  return (
    <View
      position="absolute"
      zIndex={900}
      pointerEvents={'box-none' as any}
      {...getPlacementProps(placement)}
    >
      {card}
    </View>
  );
};
