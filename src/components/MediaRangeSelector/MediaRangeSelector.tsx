import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { Pause, Play } from 'lucide-react';
import type { ContextRange } from '../ContextPicker';
import {
  clampRange,
  decodePeaks,
  formatTime,
  wordsInRange,
  type TimedWord,
} from './MediaRangeSelector.utils';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export interface MediaRangeLabels {
  play: string;
  pause: string;
  timeline: string;
  start: string;
  end: string;
  words: string;
  loading: string;
  failed: string;
  /** A position in the sound, in seconds. */
  time: (seconds: number) => string;
  range: (start: string, end: string) => string;
}

const LABELS: MediaRangeLabels = {
  play: 'Play',
  pause: 'Pause',
  timeline: 'Waveform: drag to pick a passage',
  start: 'Start of the passage',
  end: 'End of the passage',
  words: 'Words of the passage',
  loading: 'Loading the sound…',
  failed: 'The waveform could not be read.',
  time: formatTime,
  range: (start, end) => `${start} to ${end}`,
};

export interface MediaRangeSelectorProps {
  /** A sound, or a video whose sound is drawn. */
  src: string;
  value: ContextRange | null;
  onChange: (range: ContextRange | null) => void;
  /** Already measured on a server: nothing is decoded here. */
  peaks?: ReadonlyArray<number>;
  duration?: number;
  /** With their times. A click takes one, Shift extends to it. */
  words?: ReadonlyArray<TimedWord>;
  /** Passages where someone speaks, drawn under the waveform. */
  segments?: ReadonlyArray<ContextRange>;
  /** The player of the app. Without it, one plays the sound here. */
  mediaRef?: React.RefObject<HTMLMediaElement | null>;
  onTimeChange?: (time: number) => void;
  height?: number;
  labels?: Partial<MediaRangeLabels>;
}

const BARS = 320;

/** A timeline to point at a passage: with the mouse, with the words, or with the arrows. */
export const MediaRangeSelector: React.FC<MediaRangeSelectorProps> = ({
  src,
  value,
  onChange,
  peaks: givenPeaks,
  duration: givenDuration,
  words = [],
  segments = [],
  mediaRef,
  onTimeChange,
  height = 76,
  labels: givenLabels,
}) => {
  const labels = { ...LABELS, ...givenLabels };
  const ownRef = useRef<HTMLAudioElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [decoded, setDecoded] = useState<{
    peaks: number[];
    duration: number;
  } | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const drag = useRef<{ from: number; edge?: 'start' | 'end' } | null>(null);
  const media = () => mediaRef?.current ?? ownRef.current;
  const latest = useRef({ value, onTimeChange });
  latest.current = { value, onTimeChange };

  useEffect(() => {
    if (givenPeaks && givenDuration) {
      setState('ready');
      return;
    }
    const controller = new AbortController();
    setState('loading');
    setDecoded(null);
    decodePeaks(src, BARS, controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return;
        setDecoded(result);
        setState('ready');
      },
      () => {
        if (!controller.signal.aborted) setState('failed');
      }
    );
    return () => controller.abort();
  }, [src, givenPeaks, givenDuration]);

  const [mediaDuration, setMediaDuration] = useState(0);
  const duration = givenDuration ?? decoded?.duration ?? mediaDuration;
  const peaks = givenPeaks ?? decoded?.peaks ?? [];

  useEffect(() => {
    const element = media();
    if (!element) return;
    let frame = 0;
    const read = () => {
      const { value: range } = latest.current;
      // With a passage chosen, that passage is what one listens to.
      if (range && !element.paused && element.currentTime >= range.end)
        element.currentTime = range.start;
      setTime(element.currentTime);
      latest.current.onTimeChange?.(element.currentTime);
      if (!element.paused) frame = requestAnimationFrame(read);
    };
    const play = () => {
      setPlaying(true);
      read();
    };
    const pause = () => {
      setPlaying(false);
      cancelAnimationFrame(frame);
      read();
    };
    const known = () =>
      setMediaDuration(
        Number.isFinite(element.duration) ? element.duration : 0
      );
    known();
    element.addEventListener('play', play);
    element.addEventListener('pause', pause);
    element.addEventListener('seeked', read);
    element.addEventListener('loadedmetadata', known);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('play', play);
      element.removeEventListener('pause', pause);
      element.removeEventListener('seeked', read);
      element.removeEventListener('loadedmetadata', known);
    };
  }, [src, mediaRef]);

  const seek = (to: number) => {
    const element = media();
    if (element) element.currentTime = to;
    setTime(to);
  };
  const timeAt = (clientX: number) => {
    const box = trackRef.current!.getBoundingClientRect();
    const share = box.width ? (clientX - box.left) / box.width : 0;
    return Math.max(0, Math.min(1, share)) * duration;
  };
  const percent = (at: number) => `${duration ? (at / duration) * 100 : 0}%`;
  const chosen = useMemo(
    () => (value ? new Set(wordsInRange(words, value)) : new Set<TimedWord>()),
    [words, value]
  );

  const handle = (edge: 'start' | 'end') =>
    value ? (
      <View
        role="slider"
        tabIndex={0}
        aria-label={labels[edge]}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration * 10) / 10}
        aria-valuenow={Math.round(value[edge] * 100) / 100}
        aria-valuetext={labels.time(value[edge])}
        onPointerDown={(event: React.PointerEvent) => {
          event.stopPropagation();
          drag.current = {
            from: edge === 'start' ? value.end : value.start,
            edge,
          };
          trackRef.current?.setPointerCapture?.(event.pointerId);
        }}
        onKeyDown={(event: React.KeyboardEvent) => {
          const step =
            event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          event.preventDefault();
          event.stopPropagation();
          const by = step * (event.shiftKey ? 1 : 0.1);
          const next =
            edge === 'start'
              ? {
                  ...value,
                  start: Math.min(value.end - 0.05, value.start + by),
                }
              : { ...value, end: Math.max(value.start + 0.05, value.end + by) };
          onChange(clampRange(next, duration));
        }}
        position="absolute"
        top={0}
        bottom={0}
        width={24}
        zIndex={2}
        cursor="ew-resize"
        display="grid"
        style={{
          left: percent(value[edge]),
          transform: 'translateX(-50%)',
          placeItems: 'center',
          touchAction: 'none',
        }}
      >
        <View
          width={4}
          height="100%"
          borderRadius={2}
          backgroundColor="theme-text"
        />
      </View>
    ) : null;

  return (
    <Vertical data-media-range="" gap={8} minWidth={0}>
      <Horizontal alignItems="center" gap={10} minWidth={0}>
        <View
          as="button"
          fontFamily={INHERITED_FONT}
          type="button"
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
          onClick={() => {
            const element = media();
            if (!element) return;
            if (playing) {
              element.pause();
              return;
            }
            if (value && (time < value.start || time >= value.end - 0.02))
              seek(value.start);
            void element.play()?.catch(() => setState('failed'));
          }}
          width={44}
          height={44}
          flexShrink={0}
          display="grid"
          style={{ placeItems: 'center' }}
          padding={0}
          border="1px solid"
          borderColor="theme-border"
          borderRadius={12}
          backgroundColor="theme-surface"
          color="theme-text"
          cursor="pointer"
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </View>
        <View
          ref={trackRef}
          role="group"
          aria-label={labels.timeline}
          position="relative"
          flex={1}
          minWidth={0}
          height={height}
          border="1px solid"
          borderColor="theme-border"
          borderRadius={12}
          backgroundColor="theme-surface"
          overflow="hidden"
          cursor="text"
          style={{ touchAction: 'pan-y' }}
          onPointerDown={(event: React.PointerEvent) => {
            if (!duration || event.button !== 0) return;
            const at = timeAt(event.clientX);
            drag.current = { from: at };
            trackRef.current?.setPointerCapture?.(event.pointerId);
            seek(at);
          }}
          onPointerMove={(event: React.PointerEvent) => {
            const from = drag.current;
            if (!from) return;
            const at = timeAt(event.clientX);
            if (from.edge || Math.abs(at - from.from) > duration / 200)
              onChange(clampRange({ start: from.from, end: at }, duration));
          }}
          onPointerUp={(event: React.PointerEvent) => {
            const from = drag.current;
            drag.current = null;
            if (!from || from.edge) return;
            // A click places the head; outside of the passage, it also leaves it.
            const at = timeAt(event.clientX);
            if (
              value &&
              Math.abs(at - from.from) <= duration / 200 &&
              (at < value.start || at > value.end)
            )
              onChange(null);
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
        >
          {segments.map((segment) => (
            <View
              key={`${segment.start}-${segment.end}`}
              data-speech=""
              position="absolute"
              bottom={0}
              height={3}
              backgroundColor="theme-muted"
              style={{
                left: percent(segment.start),
                width: percent(segment.end - segment.start),
              }}
            />
          ))}
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${Math.max(1, peaks.length)} 100`}
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: '8px 0',
              width: '100%',
              height: 'calc(100% - 16px)',
              color: 'inherit',
            }}
          >
            {peaks.map((peak, index) => {
              const at = ((index + 0.5) / peaks.length) * duration;
              const on = !value || (at >= value.start && at <= value.end);
              const size = Math.max(2, peak * 100);
              return (
                <rect
                  key={index}
                  x={index + 0.15}
                  width={0.7}
                  y={50 - size / 2}
                  height={size}
                  fill="currentColor"
                  opacity={on ? 0.9 : 0.32}
                />
              );
            })}
          </svg>
          {value ? (
            <View
              data-range=""
              position="absolute"
              top={0}
              bottom={0}
              pointerEvents="none"
              backgroundColor="theme-text-100"
              style={{
                left: percent(value.start),
                width: percent(value.end - value.start),
              }}
            />
          ) : null}
          <View
            data-playhead=""
            position="absolute"
            top={0}
            bottom={0}
            width={2}
            pointerEvents="none"
            backgroundColor="theme-error"
            style={{ left: percent(time) }}
          />
          {handle('start')}
          {handle('end')}
        </View>
        <Text
          fontSize={13}
          color="theme-muted"
          whiteSpace="nowrap"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {value
            ? labels.range(labels.time(value.start), labels.time(value.end))
            : labels.time(time)}
        </Text>
      </Horizontal>
      {state === 'loading' || state === 'failed' ? (
        <Text role="status" fontSize={13} color="theme-muted">
          {labels[state]}
        </Text>
      ) : null}
      {words.length ? (
        <Horizontal
          role="group"
          aria-label={labels.words}
          flexWrap="wrap"
          gap={2}
        >
          {words.map((word, index) => {
            const on = chosen.has(word);
            return (
              <View
                key={`${word.start}-${index}`}
                as="button"
                type="button"
                aria-pressed={on}
                title={labels.time(word.start)}
                onClick={(event: React.MouseEvent) => {
                  const next = { start: word.start, end: word.end };
                  onChange(
                    event.shiftKey && value
                      ? {
                          start: Math.min(value.start, next.start),
                          end: Math.max(value.end, next.end),
                        }
                      : next
                  );
                  seek(word.start);
                }}
                padding="5px 7px"
                border="none"
                borderRadius={7}
                fontFamily={INHERITED_FONT}
                fontSize={14}
                cursor="pointer"
                fontWeight={on ? 700 : 400}
                color="theme-text"
                backgroundColor={on ? 'color-gray-200' : 'transparent'}
                _hover={{ backgroundColor: 'color-gray-100' }}
              >
                {word.text}
              </View>
            );
          })}
        </Horizontal>
      ) : null}
      {mediaRef ? null : (
        <audio ref={ownRef} src={src} preload="metadata" hidden />
      )}
    </Vertical>
  );
};
