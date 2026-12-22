import { CHAT_COMPOSER_LABELS } from './ChatComposer.labels';
import type { ChoiceCardLayoutKind } from './ChatComposer.props';

export const TEXT_EXTENSIONS: readonly string[] = [
  '.txt',
  '.md',
  '.csv',
  '.tsv',
  '.log',
  '.json',
  '.html',
  '.htm',
  '.eml',
  '.xml',
  '.yaml',
  '.yml',
];

export const ACCEPTED_EXTENSIONS: readonly string[] = [
  ...TEXT_EXTENSIONS,
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
];

export const DEFAULT_MAX_FILES = 4;
export const DEFAULT_MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_DICTATION_SECONDS = 60;

export const COMPOSER_FOCUS_RING = {
  outline: '2px solid',
  outlineColor: 'theme-secondary',
  outlineOffset: 2,
} as const;

export const INLINE_PCM_WORKLET_SOURCE = `
class StudioPcm extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunk = new Float32Array(2048);
    this.i = 0;
  }
  process(inputs) {
    const buffer = inputs[0] && inputs[0][0];
    if (buffer) {
      for (let k = 0; k < buffer.length; k++) {
        this.chunk[this.i++] = buffer[k];
        if (this.i === this.chunk.length) {
          this.port.postMessage(this.chunk);
          this.i = 0;
        }
      }
    }
    return true;
  }
}
registerProcessor('studio-pcm', StudioPcm);
`;

const SAFE_GOOGLE_FONT_RE = /^[A-Za-z0-9]+(?:[ -][A-Za-z0-9]+)*$/;

export const SYSTEM_FONT_FAMILIES = new Set([
  'Helvetica',
  'Georgia',
  'Trebuchet MS',
  'Verdana',
  'Courier New',
  'Arial',
  'system-ui',
  'sans-serif',
  'serif',
]);

export function foldMentionName(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${
    parts[parts.length - 1][0] || ''
  }`.toUpperCase();
}

export function sanitizeSafeHref(raw?: string): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const clean = raw.trim();
  if (!clean) return undefined;
  if (/^(?:https?:\/\/|mailto:|blob:|\/(?![/\\]))/i.test(clean)) return clean;
  return undefined;
}

export function sanitizeFontFamilyName(
  raw: string | undefined
): string | undefined {
  if (!raw) return undefined;
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean || clean.length > 64 || !SAFE_GOOGLE_FONT_RE.test(clean))
    return undefined;
  return clean;
}

export function googleFontStack(family: string | undefined): string {
  const clean = sanitizeFontFamilyName(family);
  if (!clean) return 'system-ui, sans-serif';
  return `"${clean}", system-ui, sans-serif`;
}

export function acceptsExtension(
  extensions: ReadonlyArray<string>,
  file: Pick<File, 'name'>
): boolean {
  const lower = file.name.toLowerCase();
  return extensions.some((ext) => lower.endsWith(ext.toLowerCase()));
}

export function insertDictationText(
  original: string,
  start: number,
  end: number,
  phrase: string,
  /** French writes a space before ? and !. */
  spaceBeforeMarks = false
): { value: string; caret: number } {
  const replacing = start !== end;
  const left = replacing ? original.slice(0, start) : original;
  const right = replacing ? original.slice(end) : '';
  const prefix = left && !/\s$/.test(left) ? ' ' : '';
  const suffix = right && !/^[\s.,;:!?]/.test(right) ? ' ' : '';
  const words = spaceBeforeMarks
    ? phrase.trim().replace(/([\p{L}\d»])([?!])/gu, '$1 $2')
    : phrase.trim();
  const head = left + prefix + words;
  return {
    value: head + suffix + right,
    caret: head.length,
  };
}

export async function encodeChunksToPcm16(
  sampleRate: number,
  chunks: Float32Array[],
  totalSamples: number,
  tooShort: string = CHAT_COMPOSER_LABELS.dictationTooShort
): Promise<ArrayBuffer> {
  if (totalSamples < sampleRate * 0.35) {
    throw new Error(tooShort);
  }

  const targetRate = 16_000;
  const targetLength = Math.min(
    960_000,
    Math.floor((totalSamples * targetRate) / sampleRate)
  );
  if (typeof OfflineAudioContext !== 'undefined') {
    const offline = new OfflineAudioContext(
      1,
      Math.max(1, targetLength),
      targetRate
    );
    const buffer = offline.createBuffer(1, totalSamples, sampleRate);
    const channel = buffer.getChannelData(0);
    let offset = 0;
    for (const chunk of chunks) {
      channel.set(chunk, offset);
      offset += chunk.length;
    }
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const samples = rendered.getChannelData(0);
    const pcm = Int16Array.from(samples, (v) =>
      Math.round(Math.max(-1, Math.min(1, v)) * 32767)
    );
    return pcm.buffer;
  }

  const combined = new Float32Array(totalSamples);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.length;
  }
  const ratio = sampleRate / targetRate;
  const pcm = new Int16Array(Math.max(1, targetLength));
  for (let i = 0; i < pcm.length; i++) {
    const sample =
      combined[Math.min(combined.length - 1, Math.floor(i * ratio))] || 0;
    pcm[i] = Math.round(Math.max(-1, Math.min(1, sample)) * 32767);
  }
  return pcm.buffer;
}

export function computeChoiceColumns(
  screen: string,
  optionCount: number,
  kind: ChoiceCardLayoutKind
): number {
  if (optionCount <= 1) return 1;
  if (screen === 'xs') return 1;
  if (kind === 'typography') return 2;
  if (optionCount === 2 || optionCount === 4) return 2;
  if (kind === 'svg-logo') return 3;
  if (screen === 'sm') return 2;
  return 3;
}
