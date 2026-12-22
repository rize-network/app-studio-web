import type { ContextRange } from '../ContextPicker';

export interface TimedWord {
  text: string;
  start: number;
  end: number;
}

/** The loudest point of each slice, from 0 to 1. */
export function peaksOf(samples: Float32Array, count: number): number[] {
  const size = samples.length / count;
  const peaks: number[] = [];
  let top = 0;
  for (let i = 0; i < count; i++) {
    let peak = 0;
    const end = Math.min(samples.length, Math.floor((i + 1) * size));
    // A long file is read by samples of samples: the drawing is the same, the page stays quick.
    const step = Math.max(1, Math.floor(size / 400));
    for (let j = Math.floor(i * size); j < end; j += step)
      peak = Math.max(peak, Math.abs(samples[j]));
    peaks.push(peak);
    top = Math.max(top, peak);
  }
  return top ? peaks.map((peak) => peak / top) : peaks;
}

export async function decodePeaks(
  source: string | ArrayBuffer,
  count = 400,
  signal?: AbortSignal
): Promise<{ peaks: number[]; duration: number }> {
  let bytes: ArrayBuffer;
  if (typeof source === 'string') {
    const answer = await fetch(source, { signal });
    if (!answer.ok) throw new Error(`Média illisible (${answer.status})`);
    bytes = await answer.arrayBuffer();
  } else {
    bytes = source.slice(0);
  }
  // Decoding needs no speaker: this context never asks for one.
  const context = new OfflineAudioContext(1, 1, 22050);
  const sound = await context.decodeAudioData(bytes);
  return {
    peaks: peaksOf(sound.getChannelData(0), count),
    duration: sound.duration,
  };
}

/** A range that stays inside the media, start before end, never shorter than `min`. */
export function clampRange(
  range: ContextRange,
  duration: number,
  min = 0.05
): ContextRange {
  const low = Math.max(0, Math.min(range.start, range.end));
  const high = Math.min(duration, Math.max(range.start, range.end));
  if (high - low >= min) return { start: low, end: high };
  const start = Math.max(0, Math.min(low, duration - min));
  return { start, end: Math.min(duration, start + min) };
}

/** The words a range covers for at least half of their length. */
export const wordsInRange = (
  words: ReadonlyArray<TimedWord>,
  range: ContextRange
): TimedWord[] =>
  words.filter(
    (word) =>
      Math.min(word.end, range.end) - Math.max(word.start, range.start) >=
      (word.end - word.start) / 2
  );

export function formatTime(value: number): string {
  const minutes = Math.floor(value / 60);
  const seconds = (value - minutes * 60).toFixed(1).replace('.', ',');
  return minutes ? `${minutes}:${seconds.padStart(4, '0')}` : `${seconds} s`;
}
