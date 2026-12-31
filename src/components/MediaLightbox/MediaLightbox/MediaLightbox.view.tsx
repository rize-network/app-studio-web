import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Element,
  Horizontal,
  Presence,
  Text,
  Vertical,
  View,
} from 'app-studio';
import { Portal } from '../../Portal/Portal';
import { ChevronIcon, CloseIcon } from '../../Icon/FixedIcons';
import { DialogFocus, keepTabInside } from '../../../design-system/dialogFocus';
import {
  MotionScope,
  OVERLAY_MOTION,
  useComponentMotion,
} from '../../../design-system/motion';
import type {
  MediaLightboxItem,
  MediaLightboxProps,
} from './MediaLightbox.props';

const LIGHTBOX_FOCUS_RING = {
  outline: '2px solid #ffffff',
  outlineOffset: 2,
};

function isEditableTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.max(0, Math.min(length - 1, index));
}

function renderDefaultLightboxMedia(item: MediaLightboxItem): React.ReactNode {
  const mediaType = item.type ?? 'image';
  if (mediaType === 'video') {
    return (
      <video
        src={item.src}
        poster={item.poster}
        controls
        playsInline
        aria-label={item.alt ?? item.title ?? 'Video preview'}
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          borderRadius: 8,
          backgroundColor: '#000000',
        }}
      />
    );
  }
  if (mediaType === 'audio') {
    return (
      <Vertical
        gap={16}
        alignItems="center"
        justifyContent="center"
        padding={24}
        borderRadius={16}
        backgroundColor="rgba(255, 255, 255, 0.08)"
        minWidth="min(90vw, 420px)"
      >
        {item.title && (
          <Text color="#ffffff" fontSize={16} fontWeight={600}>
            {item.title}
          </Text>
        )}
        <audio
          src={item.src}
          controls
          aria-label={item.alt ?? item.title ?? 'Audio preview'}
          style={{ width: '100%' }}
        />
      </Vertical>
    );
  }
  return (
    <img
      src={item.src}
      alt={item.alt ?? item.title ?? ''}
      style={{
        maxWidth: '100%',
        maxHeight: '100%',
        objectFit: 'contain',
        display: 'block',
        userSelect: 'none',
      }}
    />
  );
}

export const MediaLightboxView: React.FC<MediaLightboxProps> = ({
  isOpen,
  items,
  activeIndex: controlledIndex,
  defaultIndex = 0,
  onIndexChange,
  onClose,
  loop = true,
  closeOnBackdropClick = true,
  showThumbnails = false,
  renderMedia,
  renderActions,
  labels,
  disableMotion,
  views,
  ...props
}) => {
  const { reduced } = useComponentMotion(disableMotion);
  const dialogRef = useRef<HTMLDivElement>(null);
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

  const goPrevious = useCallback(() => {
    if (items.length <= 1) return;
    if (safeIndex === 0) {
      if (loop) setIndex(items.length - 1);
      return;
    }
    setIndex(safeIndex - 1);
  }, [items.length, loop, safeIndex, setIndex]);

  const goNext = useCallback(() => {
    if (items.length <= 1) return;
    if (safeIndex === items.length - 1) {
      if (loop) setIndex(0);
      return;
    }
    setIndex(safeIndex + 1);
  }, [items.length, loop, safeIndex, setIndex]);

  const handleKeyNavigation = useCallback(
    (event: KeyboardEvent | React.KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (isEditableTarget(event.target)) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        event.stopPropagation();
        goPrevious();
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        event.stopPropagation();
        goNext();
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        setIndex(0);
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        setIndex(items.length - 1);
      }
    },
    [goNext, goPrevious, items.length, onClose, setIndex]
  );

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const onWindowKeyDown = (event: KeyboardEvent) => {
      handleKeyNavigation(event);
    };
    window.addEventListener('keydown', onWindowKeyDown);
    return () => {
      window.removeEventListener('keydown', onWindowKeyDown);
    };
  }, [handleKeyNavigation, isOpen]);

  const counterText = labels?.counter
    ? labels.counter(safeIndex, items.length)
    : `${safeIndex + 1} / ${items.length}`;
  const dialogLabel = labels?.dialog ?? current?.title ?? 'Media preview';
  const closeLabel = labels?.close ?? 'Close media preview';
  const previousLabel = labels?.previous ?? 'Previous media';
  const nextLabel = labels?.next ?? 'Next media';
  const thumbnailsLabel = labels?.thumbnails ?? 'Media thumbnails';
  const canGoPrevious = items.length > 1 && (loop || safeIndex > 0);
  const canGoNext = items.length > 1 && (loop || safeIndex < items.length - 1);

  if (!items.length || !current) {
    return null;
  }

  return (
    <Portal>
      <MotionScope disableMotion={disableMotion}>
        <Presence
          show={isOpen}
          enter={reduced ? undefined : OVERLAY_MOTION.backdropEnter}
          exit={reduced ? undefined : OVERLAY_MOTION.backdropExit}
          unmountOnExit
          appear
        >
          <Vertical
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={dialogLabel}
            tabIndex={-1}
            data-media-lightbox=""
            position="fixed"
            top={0}
            right={0}
            bottom={0}
            left={0}
            zIndex={1200}
            backgroundColor="rgba(2, 6, 23, 0.94)"
            color="#f8fafc"
            outline="none"
            boxSizing="border-box"
            style={{ overscrollBehavior: 'contain' }}
            onKeyDown={(event: React.KeyboardEvent<HTMLDivElement>) => {
              handleKeyNavigation(event);
              keepTabInside(event);
            }}
            {...props}
            {...views?.backdrop}
          >
            <DialogFocus dialog={dialogRef} isOpen={isOpen} />

            <Horizontal
              alignItems="center"
              justifyContent="space-between"
              gap={12}
              paddingHorizontal={16}
              paddingVertical={12}
              flexShrink={0}
              {...views?.header}
            >
              <Horizontal alignItems="center" gap={12} minWidth={0} flex={1}>
                <Text
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  fontSize={13}
                  fontWeight={600}
                  color="#e2e8f0"
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {counterText}
                </Text>
                {current.title && (
                  <Text
                    fontSize={14}
                    fontWeight={500}
                    color="#f8fafc"
                    style={{
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {current.title}
                  </Text>
                )}
              </Horizontal>
              <Horizontal alignItems="center" gap={8} flexShrink={0}>
                {renderActions?.(current, safeIndex)}
                <Element
                  as="button"
                  type="button"
                  aria-label={closeLabel}
                  onClick={onClose}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  minWidth={44}
                  minHeight={44}
                  padding={0}
                  borderRadius={999}
                  borderWidth={0}
                  backgroundColor="rgba(255, 255, 255, 0.12)"
                  color="#ffffff"
                  cursor="pointer"
                  _hover={{ backgroundColor: 'rgba(255, 255, 255, 0.22)' }}
                  _focusVisible={LIGHTBOX_FOCUS_RING}
                >
                  <CloseIcon
                    widthHeight={20}
                    color="#ffffff"
                    aria-hidden="true"
                  />
                </Element>
              </Horizontal>
            </Horizontal>

            <Horizontal
              flex={1}
              minHeight={0}
              minWidth={0}
              position="relative"
              alignItems="center"
              justifyContent="center"
              paddingHorizontal={16}
              paddingVertical={8}
              onClick={(event: React.MouseEvent<HTMLDivElement>) => {
                if (
                  closeOnBackdropClick &&
                  event.target === event.currentTarget
                ) {
                  onClose();
                }
              }}
              {...views?.stage}
            >
              {items.length > 1 && (
                <Element
                  as="button"
                  type="button"
                  aria-label={previousLabel}
                  disabled={!canGoPrevious || undefined}
                  onClick={goPrevious}
                  position="absolute"
                  left={16}
                  top="50%"
                  zIndex={2}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  minWidth={44}
                  minHeight={44}
                  padding={0}
                  borderRadius={999}
                  borderWidth={0}
                  backgroundColor="rgba(15, 23, 42, 0.72)"
                  color="#ffffff"
                  opacity={canGoPrevious ? 1 : 0.35}
                  cursor={canGoPrevious ? 'pointer' : 'not-allowed'}
                  _hover={
                    canGoPrevious
                      ? { backgroundColor: 'rgba(30, 41, 59, 0.92)' }
                      : undefined
                  }
                  _focusVisible={LIGHTBOX_FOCUS_RING}
                  style={{ transform: 'translateY(-50%)' }}
                >
                  <ChevronIcon
                    orientation="left"
                    widthHeight={22}
                    color="#ffffff"
                    aria-hidden="true"
                  />
                </Element>
              )}

              <View
                display="flex"
                alignItems="center"
                justifyContent="center"
                width="100%"
                height="100%"
                minWidth={0}
                minHeight={0}
                onClick={(event: React.MouseEvent<HTMLDivElement>) => {
                  if (
                    closeOnBackdropClick &&
                    event.target === event.currentTarget
                  ) {
                    onClose();
                  }
                }}
              >
                {renderMedia
                  ? renderMedia(current, safeIndex)
                  : renderDefaultLightboxMedia(current)}
              </View>

              {items.length > 1 && (
                <Element
                  as="button"
                  type="button"
                  aria-label={nextLabel}
                  disabled={!canGoNext || undefined}
                  onClick={goNext}
                  position="absolute"
                  right={16}
                  top="50%"
                  zIndex={2}
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  minWidth={44}
                  minHeight={44}
                  padding={0}
                  borderRadius={999}
                  borderWidth={0}
                  backgroundColor="rgba(15, 23, 42, 0.72)"
                  color="#ffffff"
                  opacity={canGoNext ? 1 : 0.35}
                  cursor={canGoNext ? 'pointer' : 'not-allowed'}
                  _hover={
                    canGoNext
                      ? { backgroundColor: 'rgba(30, 41, 59, 0.92)' }
                      : undefined
                  }
                  _focusVisible={LIGHTBOX_FOCUS_RING}
                  style={{ transform: 'translateY(-50%)' }}
                >
                  <ChevronIcon
                    orientation="right"
                    widthHeight={22}
                    color="#ffffff"
                    aria-hidden="true"
                  />
                </Element>
              )}
            </Horizontal>

            {(current.caption || (showThumbnails && items.length > 1)) && (
              <Vertical
                gap={12}
                alignItems="center"
                paddingHorizontal={16}
                paddingVertical={12}
                flexShrink={0}
                {...views?.footer}
              >
                {current.caption && (
                  <Text
                    color="#e2e8f0"
                    fontSize={14}
                    lineHeight={1.5}
                    style={{ textAlign: 'center', maxWidth: 720 }}
                  >
                    {current.caption}
                  </Text>
                )}
                {showThumbnails && items.length > 1 && (
                  <Horizontal
                    role="group"
                    aria-label={thumbnailsLabel}
                    gap={8}
                    maxWidth="100%"
                    padding={4}
                    style={{ overflowX: 'auto' }}
                  >
                    {items.map((item, idx) => {
                      const isActive = idx === safeIndex;
                      const thumbSrc =
                        item.thumbnail ?? item.poster ?? item.src;
                      return (
                        <Element
                          key={item.id}
                          as="button"
                          type="button"
                          aria-label={
                            item.alt || item.title || `View media ${idx + 1}`
                          }
                          aria-current={isActive ? 'true' : undefined}
                          onClick={() => setIndex(idx)}
                          minWidth={44}
                          minHeight={44}
                          width={56}
                          height={44}
                          padding={0}
                          borderRadius={6}
                          borderWidth={2}
                          borderStyle="solid"
                          borderColor={
                            isActive ? '#ffffff' : 'rgba(255, 255, 255, 0.2)'
                          }
                          opacity={isActive ? 1 : 0.65}
                          overflow="hidden"
                          backgroundColor="#0f172a"
                          cursor="pointer"
                          flexShrink={0}
                          _focusVisible={LIGHTBOX_FOCUS_RING}
                        >
                          <img
                            src={thumbSrc}
                            alt=""
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              display: 'block',
                            }}
                          />
                        </Element>
                      );
                    })}
                  </Horizontal>
                )}
              </Vertical>
            )}
          </Vertical>
        </Presence>
      </MotionScope>
    </Portal>
  );
};
