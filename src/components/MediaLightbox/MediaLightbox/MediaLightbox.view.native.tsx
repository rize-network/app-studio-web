import React, { useCallback, useState } from 'react';
import { Image, Modal as RNModal, Pressable } from 'react-native';
import { Horizontal, SafeArea, Text, Vertical, View } from 'app-studio';
import { ChevronIcon, CloseIcon } from '../../Icon/FixedIcons';
import { useComponentMotion } from '../../../design-system/motion';
import type { MediaLightboxProps } from './MediaLightbox.props';

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, index));
}

export const MediaLightboxView: React.FC<MediaLightboxProps> = ({
  isOpen,
  items,
  activeIndex: controlledIndex,
  defaultIndex = 0,
  onIndexChange,
  onClose,
  loop = true,
  renderMedia,
  renderActions,
  labels,
  disableMotion,
  views,
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const [uncontrolledIndex, setUncontrolledIndex] = useState(defaultIndex);
  const rawIndex =
    controlledIndex !== undefined ? controlledIndex : uncontrolledIndex;
  const safeIndex = clampIndex(rawIndex, items.length);
  const current = items[safeIndex];

  const setIndex = useCallback(
    (next: number) => {
      if (!items.length) return;
      const clamped = clampIndex(next, items.length);
      if (controlledIndex === undefined) {
        setUncontrolledIndex(clamped);
      }
      onIndexChange?.(clamped);
    },
    [controlledIndex, items.length, onIndexChange]
  );

  const goPrevious = () => {
    if (items.length <= 1) return;
    if (safeIndex === 0) {
      if (loop) setIndex(items.length - 1);
      return;
    }
    setIndex(safeIndex - 1);
  };

  const goNext = () => {
    if (items.length <= 1) return;
    if (safeIndex === items.length - 1) {
      if (loop) setIndex(0);
      return;
    }
    setIndex(safeIndex + 1);
  };

  if (!items.length || !current) {
    return null;
  }

  const counterText = labels?.counter
    ? labels.counter(safeIndex, items.length)
    : `${safeIndex + 1} / ${items.length}`;
  const closeLabel = labels?.close ?? 'Close media preview';
  const previousLabel = labels?.previous ?? 'Previous media';
  const nextLabel = labels?.next ?? 'Next media';
  const canGoPrevious = items.length > 1 && (loop || safeIndex > 0);
  const canGoNext = items.length > 1 && (loop || safeIndex < items.length - 1);

  return (
    <RNModal
      visible={isOpen}
      transparent
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={onClose}
    >
      <SafeArea
        flex={1}
        backgroundColor="rgba(2, 6, 23, 0.94)"
        {...props}
        {...views?.backdrop}
      >
        <Vertical flex={1}>
          <Horizontal
            alignItems="center"
            justifyContent="space-between"
            paddingHorizontal={16}
            paddingVertical={12}
            gap={12}
            {...views?.header}
          >
            <Horizontal alignItems="center" gap={12} flex={1}>
              <Text
                accessibilityLiveRegion="polite"
                color="#e2e8f0"
                fontSize={13}
                fontWeight="600"
              >
                {counterText}
              </Text>
              {current.title && (
                <Text
                  color="#f8fafc"
                  fontSize={14}
                  fontWeight="500"
                  numberOfLines={1}
                >
                  {current.title}
                </Text>
              )}
            </Horizontal>
            <Horizontal alignItems="center" gap={8}>
              {renderActions?.(current, safeIndex)}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={closeLabel}
                onPress={onClose}
                style={{
                  minWidth: 44,
                  minHeight: 44,
                  borderRadius: 22,
                  backgroundColor: 'rgba(255,255,255,0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CloseIcon widthHeight={20} color="#ffffff" />
              </Pressable>
            </Horizontal>
          </Horizontal>

          <View
            flex={1}
            alignItems="center"
            justifyContent="center"
            paddingHorizontal={16}
            {...views?.stage}
          >
            {renderMedia ? (
              renderMedia(current, safeIndex)
            ) : (
              <Image
                source={{ uri: current.poster ?? current.src }}
                accessibilityLabel={current.alt ?? current.title ?? ''}
                resizeMode="contain"
                style={{ width: '100%', height: '100%' }}
              />
            )}
          </View>

          <Vertical
            gap={12}
            paddingHorizontal={16}
            paddingVertical={12}
            alignItems="center"
            {...views?.footer}
          >
            {current.caption && (
              <Text color="#e2e8f0" fontSize={14}>
                {current.caption}
              </Text>
            )}
            {items.length > 1 && (
              <Horizontal gap={16} alignItems="center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={previousLabel}
                  accessibilityState={{ disabled: !canGoPrevious }}
                  disabled={!canGoPrevious}
                  onPress={goPrevious}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    opacity: canGoPrevious ? 1 : 0.35,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronIcon
                    orientation="left"
                    widthHeight={22}
                    color="#ffffff"
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={nextLabel}
                  accessibilityState={{ disabled: !canGoNext }}
                  disabled={!canGoNext}
                  onPress={goNext}
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    borderRadius: 22,
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    opacity: canGoNext ? 1 : 0.35,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronIcon
                    orientation="right"
                    widthHeight={22}
                    color="#ffffff"
                  />
                </Pressable>
              </Horizontal>
            )}
          </Vertical>
        </Vertical>
      </SafeArea>
    </RNModal>
  );
};
