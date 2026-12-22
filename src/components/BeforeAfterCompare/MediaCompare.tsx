import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Horizontal, Text, View } from 'app-studio';
import { Pause, Play } from 'lucide-react';
import type { ContextRange } from '../ContextPicker';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export interface MediaCompareLabels {
  play: string;
  pause: string;
  before: string;
  after: string;
  failed: string;
}

export interface MediaCompareProps {
  kind: 'audio' | 'video';
  before: string;
  after: string;
  /** Which one is heard and seen. Both run, so the other takes over at the same instant. */
  side: 'before' | 'after';
  /** The passage that changed, in seconds of the original. It plays in a loop. */
  range?: ContextRange;
  /** Where the new file starts in the original, when it holds the passage alone. */
  afterStart?: number;
  labels?: Partial<MediaCompareLabels>;
}

const LABELS: MediaCompareLabels = {
  play: 'Play the passage',
  pause: 'Pause',
  before: 'Before',
  after: 'After',
  failed: 'This file cannot be played.',
};

/** The same passage, before and after, in step: switching sides never loses the place. */
export const MediaCompare: React.FC<MediaCompareProps> = ({
  kind,
  before,
  after,
  side,
  range,
  afterStart = 0,
  labels: given,
}) => {
  const labels = { ...LABELS, ...given };
  const beforeRef = useRef<HTMLVideoElement>(null);
  const afterRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const from = range?.start ?? 0;
  const to = range?.end;

  const place = useCallback(
    (time: number) => {
      if (beforeRef.current) beforeRef.current.currentTime = time;
      if (afterRef.current)
        afterRef.current.currentTime = Math.max(0, time - afterStart);
    },
    [afterStart]
  );

  useEffect(() => setFailed(false), [before, after]);
  useEffect(() => place(from), [place, from, before, after]);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      const lead = beforeRef.current;
      const other = afterRef.current;
      if (lead) {
        const end = to ?? lead.duration;
        if (lead.ended || (Number.isFinite(end) && lead.currentTime >= end)) {
          place(from);
          void lead.play().catch(() => setPlaying(false));
          void other?.play().catch(() => undefined);
        } else if (
          other &&
          Math.abs(other.currentTime + afterStart - lead.currentTime) > 0.12
        ) {
          other.currentTime = Math.max(0, lead.currentTime - afterStart);
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, from, to, afterStart, place]);

  const toggle = async () => {
    const both = [beforeRef.current, afterRef.current];
    if (playing) {
      both.forEach((element) => element?.pause());
      setPlaying(false);
      return;
    }
    place(from);
    try {
      await Promise.all(both.map((element) => element?.play()));
      setPlaying(true);
    } catch {
      both.forEach((element) => element?.pause());
      setFailed(true);
    }
  };

  const Media = kind;
  const media = (which: 'before' | 'after') => (
    <Media
      ref={(which === 'before' ? beforeRef : afterRef) as never}
      src={which === 'before' ? before : after}
      preload="auto"
      playsInline
      muted={side !== which}
      data-compare-side={which}
      aria-hidden={side !== which}
      onLoadedMetadata={() => place(from)}
      onError={() => setFailed(true)}
      style={
        kind === 'audio'
          ? { display: 'none' }
          : {
              display: 'block',
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              visibility: side === which ? 'visible' : 'hidden',
              ...(which === 'after' ? { position: 'absolute', inset: 0 } : {}),
            }
      }
    />
  );

  return (
    <View position="relative" data-media-compare={side}>
      {media('before')}
      {media('after')}
      <Horizontal
        alignItems="center"
        gap={10}
        padding={kind === 'audio' ? 0 : '10px 0 0'}
      >
        <View
          as="button"
          fontFamily={INHERITED_FONT}
          type="button"
          onClick={() => void toggle()}
          aria-label={playing ? labels.pause : labels.play}
          title={playing ? labels.pause : labels.play}
          width={44}
          height={44}
          display="grid"
          style={{ placeItems: 'center' }}
          border="1px solid"
          borderColor="theme-border"
          borderRadius={12}
          padding={0}
          backgroundColor="theme-surface"
          color="theme-text"
          cursor="pointer"
        >
          {playing ? <Pause size={18} /> : <Play size={18} />}
        </View>
        <Text
          role={failed ? 'alert' : 'status'}
          fontSize={13}
          color={failed ? 'theme-error' : 'theme-muted'}
        >
          {failed ? labels.failed : labels[side]}
        </Text>
      </Horizontal>
    </View>
  );
};
