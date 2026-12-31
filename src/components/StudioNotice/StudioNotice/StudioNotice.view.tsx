import React, { useEffect, useState } from 'react';
import {
  Element,
  Horizontal,
  Presence,
  Text,
  Vertical,
  View,
} from 'app-studio';
import { CloseIcon } from '../../Icon/FixedIcons';
import {
  MotionScope,
  OVERLAY_MOTION,
  useComponentMotion,
} from '../../../design-system/motion';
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
    borderColor: 'rgba(255, 255, 255, 0.14)',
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

const PLACEMENT_LAYOUT: Record<
  Exclude<StudioNoticePlacement, 'inline'>,
  Record<string, any>
> = {
  'bottom-center': {
    bottom: 16,
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  'bottom-left': {
    bottom: 16,
    left: 16,
    right: 16,
    justifyContent: 'flex-start',
  },
  'bottom-right': {
    bottom: 16,
    left: 16,
    right: 16,
    justifyContent: 'flex-end',
  },
  'top-center': {
    top: 16,
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
};

const FOCUS_RING = {
  outline: '2px solid theme-primary',
  outlineOffset: 2,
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
  pauseOnHover = true,
  placement = 'bottom-center',
  disableMotion,
  views,
  ...props
}) => {
  const { reduced, transition } = useComponentMotion(disableMotion);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPaused = pauseOnHover && (isHovered || isFocused);

  useEffect(() => {
    if (!isOpen || !onDismiss || !duration || duration <= 0 || isPaused) {
      return undefined;
    }
    const timer = setTimeout(() => {
      onDismiss();
    }, duration);
    return () => {
      clearTimeout(timer);
    };
  }, [isOpen, onDismiss, duration, isPaused]);

  useEffect(() => {
    if (!isOpen) {
      setIsHovered(false);
      setIsFocused(false);
    }
  }, [isOpen]);

  const palette = TONE_SURFACE[tone];
  const role = tone === 'error' ? 'alert' : 'status';
  const ariaLive = tone === 'error' ? 'assertive' : 'polite';

  const notice = (
    <Horizontal
      role={role}
      aria-live={ariaLive}
      aria-atomic="true"
      data-studio-notice=""
      data-tone={tone}
      pointerEvents="auto"
      alignItems="center"
      gap={12}
      paddingVertical={8}
      paddingLeft={14}
      paddingRight={isDismissible && onDismiss ? 6 : 12}
      borderRadius={12}
      borderWidth={1}
      borderStyle="solid"
      backgroundColor={palette.backgroundColor}
      borderColor={palette.borderColor}
      color={palette.color}
      shadow="lg"
      maxWidth="min(92vw, 640px)"
      boxSizing="border-box"
      transition={transition('fast')}
      onMouseEnter={pauseOnHover ? () => setIsHovered(true) : undefined}
      onMouseLeave={pauseOnHover ? () => setIsHovered(false) : undefined}
      onFocus={pauseOnHover ? () => setIsFocused(true) : undefined}
      onBlur={
        pauseOnHover
          ? (event: React.FocusEvent<HTMLDivElement>) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null
                )
              ) {
                setIsFocused(false);
              }
            }
          : undefined
      }
      {...props}
      {...views?.container}
    >
      <Vertical flex={1} minWidth={0} gap={2} {...views?.content}>
        <Text
          color={palette.color}
          fontSize={14}
          fontWeight={500}
          lineHeight={1.4}
        >
          {message}
        </Text>
        {description != null && (
          <Text
            color={palette.color}
            opacity={0.8}
            fontSize={12}
            lineHeight={1.4}
          >
            {description}
          </Text>
        )}
      </Vertical>

      {(primaryAction || secondaryAction || (isDismissible && onDismiss)) && (
        <Horizontal
          alignItems="center"
          gap={6}
          flexShrink={0}
          {...views?.actions}
        >
          {secondaryAction && (
            <Element
              as="button"
              type="button"
              aria-label={secondaryAction.ariaLabel}
              disabled={secondaryAction.isDisabled || undefined}
              onClick={secondaryAction.onClick}
              minHeight={36}
              paddingHorizontal={10}
              borderRadius={8}
              borderWidth={1}
              borderStyle="solid"
              borderColor="rgba(255, 255, 255, 0.22)"
              backgroundColor="transparent"
              color={palette.color}
              fontSize={13}
              fontWeight={500}
              cursor={secondaryAction.isDisabled ? 'not-allowed' : 'pointer'}
              opacity={secondaryAction.isDisabled ? 0.5 : 1}
              _hover={
                secondaryAction.isDisabled
                  ? undefined
                  : { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
              }
              _focusVisible={FOCUS_RING}
              style={{ fontFamily: 'inherit', whiteSpace: 'nowrap' }}
            >
              {secondaryAction.label}
            </Element>
          )}
          {primaryAction && (
            <Element
              as="button"
              type="button"
              aria-label={primaryAction.ariaLabel}
              disabled={primaryAction.isDisabled || undefined}
              onClick={primaryAction.onClick}
              minHeight={36}
              paddingHorizontal={12}
              borderRadius={8}
              borderWidth={0}
              backgroundColor={palette.accent}
              color="#0f172a"
              fontSize={13}
              fontWeight={600}
              cursor={primaryAction.isDisabled ? 'not-allowed' : 'pointer'}
              opacity={primaryAction.isDisabled ? 0.5 : 1}
              _hover={primaryAction.isDisabled ? undefined : { opacity: 0.9 }}
              _focusVisible={FOCUS_RING}
              style={{ fontFamily: 'inherit', whiteSpace: 'nowrap' }}
            >
              {primaryAction.label}
            </Element>
          )}
          {isDismissible && onDismiss && (
            <Element
              as="button"
              type="button"
              aria-label={dismissLabel}
              onClick={onDismiss}
              display="inline-flex"
              alignItems="center"
              justifyContent="center"
              minWidth={44}
              minHeight={44}
              padding={0}
              borderRadius={8}
              borderWidth={0}
              backgroundColor="transparent"
              color={palette.color}
              opacity={0.8}
              cursor="pointer"
              _hover={{
                opacity: 1,
                backgroundColor: 'rgba(255, 255, 255, 0.12)',
              }}
              _focusVisible={FOCUS_RING}
              {...views?.dismissButton}
            >
              <CloseIcon
                widthHeight={16}
                color={palette.color}
                aria-hidden="true"
              />
            </Element>
          )}
        </Horizontal>
      )}
    </Horizontal>
  );

  const animatedNotice = (
    <MotionScope disableMotion={disableMotion}>
      <Presence
        show={isOpen}
        enter={reduced ? undefined : OVERLAY_MOTION.modalEnter}
        exit={reduced ? undefined : OVERLAY_MOTION.modalExit}
        unmountOnExit
        appear
      >
        {notice}
      </Presence>
    </MotionScope>
  );

  if (placement === 'inline') {
    return animatedNotice;
  }

  return (
    <View
      position="fixed"
      zIndex={900}
      display="flex"
      pointerEvents="none"
      paddingHorizontal={16}
      boxSizing="border-box"
      {...PLACEMENT_LAYOUT[placement]}
    >
      {animatedNotice}
    </View>
  );
};
