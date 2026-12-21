import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Horizontal,
  Responsive,
  Text,
  Vertical,
  View,
  useTheme,
} from 'app-studio';
import { ArrowUp, AtSign, Mic, Plus, Square, X } from 'lucide-react';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { ChatAttachmentStrip, CircleActionButton } from './ChatAttachments';
import type {
  ChatAttachment,
  ChatComposerHandle,
  ChatComposerProps,
  ChatMentionMember,
} from './ChatComposer.props';
import {
  ACCEPTED_EXTENSIONS,
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_FILE_BYTES,
  INLINE_PCM_WORKLET_SOURCE,
  MAX_DICTATION_SECONDS,
  SYSTEM_FONT_FAMILIES,
  TEXT_EXTENSIONS,
  acceptsExtension,
  encodeChunksToPcm16,
  foldMentionName,
  getInitials,
  insertDictationText,
  sanitizeFontFamilyName,
} from './ChatComposer.utils';
import { InlineChoiceDeck } from './InlineChoiceDeck';

const PILL_SURFACE = {
  width: '100%',
  minWidth: 0,
  boxSizing: 'border-box',
  alignItems: 'center',
  minHeight: 46,
  gap: 8,
  padding: 8,
  borderRadius: 23,
  backgroundColor: 'theme-surface',
  border: '1px solid',
  borderColor: 'theme-border',
  boxShadow: '0 6px 24px rgba(0, 0, 0, 0.05), 0 1px 3px rgba(0, 0, 0, 0.03)',
  _focusWithin: { borderColor: 'color-gray-400' },
} as const;

function useMentionPosition(
  anchorRef: React.RefObject<HTMLDivElement | null>,
  open: boolean
): { down: boolean; height: number } | null {
  const [position, setPosition] = useState<{
    down: boolean;
    height: number;
  } | null>(null);

  useLayoutEffect(() => {
    if (!open || typeof window === 'undefined') {
      setPosition(null);
      return;
    }
    const field = anchorRef.current;
    if (!field) return;

    const viewport = window.visualViewport;
    const bounds: HTMLElement[] = [];
    for (let node = field.parentElement; node; node = node.parentElement) {
      if (getComputedStyle(node).overflowY !== 'visible') {
        bounds.push(node);
      }
      if (node.getAttribute('role') === 'dialog') break;
    }

    const measure = () => {
      let top = viewport?.offsetTop ?? 0;
      let bottom = top + (viewport?.height ?? window.innerHeight);
      for (const node of bounds) {
        const start = node.getBoundingClientRect().top + node.clientTop;
        top = Math.max(top, start);
        bottom = Math.min(bottom, start + node.clientHeight);
      }
      const rect = field.getBoundingClientRect();
      const above = rect.top - top;
      const below = bottom - rect.bottom;
      const down = below >= above;
      const height = Math.max(
        0,
        Math.min(240, Math.floor(Math.max(above, below)) - 12)
      );
      setPosition((prev) =>
        prev?.down === down && prev.height === height ? prev : { down, height }
      );
    };

    measure();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(measure)
        : null;
    if (observer) {
      for (const node of [field, ...bounds]) observer.observe(node);
    }
    window.addEventListener('scroll', measure, true);
    window.addEventListener('resize', measure);
    viewport?.addEventListener('scroll', measure);
    viewport?.addEventListener('resize', measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('resize', measure);
      viewport?.removeEventListener('scroll', measure);
      viewport?.removeEventListener('resize', measure);
    };
  }, [anchorRef, open]);

  return position;
}

export const ChatComposer = forwardRef<ChatComposerHandle, ChatComposerProps>(
  function ChatComposer(
    {
      value,
      defaultValue = '',
      onChange,
      onSubmit,
      onDraftChange,
      name,
      placeholder,
      inputLabel,
      submitLabel = 'Envoyer',
      micLabel = 'Dicter',
      disabled = false,
      submitDisabled = false,
      working = false,
      workingLabel,
      stopLabel = 'Arrêter la génération',
      onStop,
      maxLength,
      submitOnEnter = false,
      compact = false,
      discussion = false,
      tools,
      leftButtons,
      inputId,
      required = false,
      attachments = false,
      initialFiles = [],
      onFiles,
      maxFiles = DEFAULT_MAX_FILES,
      maxFileSizeBytes = DEFAULT_MAX_FILE_BYTES,
      acceptedExtensions = ACCEPTED_EXTENSIONS,
      textExtensions = TEXT_EXTENSIONS,
      allowEmpty = false,
      sendVoice = true,
      allowVoice,
      maxDictationSeconds = MAX_DICTATION_SECONDS,
      recorderWorkletUrl,
      mentions = [],
      activeChoice = null,
      loadGoogleFonts = false,
      resolveAttachmentUrl,
      resolveAvatarUrl,
      onUpload,
      onTranscribe,
      onError,
    },
    ref
  ) {
    const { getColor } = useTheme();

    const [draft, setDraft] = useState(defaultValue);
    const [files, setFiles] = useState<ChatAttachment[]>(initialFiles);
    const [pendingUpload, setPendingUpload] = useState(false);
    const [error, setError] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [mentionState, setMentionState] = useState<{
      start: number;
      end: number;
      query: string;
      index: number;
    } | null>(null);

    const [voicePhase, setVoicePhase] = useState<
      'idle' | 'initializing' | 'recording' | 'transcribing'
    >('idle');
    const [voiceSeconds, setVoiceSeconds] = useState(0);
    const [previousBeforeVoice, setPreviousBeforeVoice] = useState<
      string | null
    >(null);

    const editorRef = useRef<HTMLTextAreaElement>(null);
    const pickerRef = useRef<HTMLInputElement>(null);
    const anchorRef = useRef<HTMLDivElement>(null);
    const waveCanvasRef = useRef<HTMLCanvasElement>(null);
    const uploadAbortRef = useRef<AbortController | null>(null);
    const voiceAbortRef = useRef<AbortController | null>(null);
    const voiceCleanupRef = useRef<(() => void) | null>(null);
    const waveValuesRef = useRef<number[]>([]);
    const stopVoiceRef = useRef<
      ((submitAfter?: boolean) => Promise<void>) | null
    >(null);

    const listId = useId();
    const text = value ?? draft;

    const setTextValue = useCallback(
      (nextText: string, currentFiles = files) => {
        if (value === undefined) setDraft(nextText);
        onChange?.(nextText);
        onDraftChange?.({ text: nextText, files: currentFiles });
      },
      [files, onChange, onDraftChange, value]
    );

    const setFilesValue = useCallback(
      (nextFiles: ChatAttachment[]) => {
        setFiles(nextFiles);
        onFiles?.(nextFiles);
        onDraftChange?.({ text, files: nextFiles });
      },
      [onDraftChange, onFiles, text]
    );

    const reportError = useCallback(
      (message: string) => {
        setError(message);
        onError?.(message);
      },
      [onError]
    );

    const cancelDictation = useCallback(() => {
      voiceAbortRef.current?.abort();
      voiceAbortRef.current = null;
      voiceCleanupRef.current?.();
      voiceCleanupRef.current = null;
      stopVoiceRef.current = null;
      waveValuesRef.current = [];
      setVoicePhase('idle');
      setVoiceSeconds(0);
    }, []);

    useEffect(() => {
      return () => {
        uploadAbortRef.current?.abort();
        cancelDictation();
      };
    }, [cancelDictation]);

    useImperativeHandle(
      ref,
      () => ({
        focus: () => editorRef.current?.focus(),
        cancelDictation,
      }),
      [cancelDictation]
    );

    const candidates = useMemo(() => {
      if (!mentionState) return [];
      return mentions.filter((member) =>
        foldMentionName(member.name).startsWith(mentionState.query)
      );
    }, [mentionState, mentions]);

    const mentionMenu = useMentionPosition(anchorRef, candidates.length > 0);

    const detectMention = useCallback(
      (el: HTMLTextAreaElement | null) => {
        if (!el || !mentions.length) {
          setMentionState(null);
          return;
        }
        const end = el.selectionStart ?? el.value.length;
        const match = el.value
          .slice(0, end)
          .match(/(?<![\p{L}\p{N}._%+-])@([\p{L}\p{M}\p{N}_-]*)$/u);
        setMentionState(
          match && match.index !== undefined
            ? {
                start: match.index,
                end,
                query: foldMentionName(match[1]),
                index: 0,
              }
            : null
        );
      },
      [mentions.length]
    );

    const insertMention = useCallback(
      (member?: ChatMentionMember) => {
        const el = editorRef.current;
        if (!el) return;
        const start =
          member && mentionState
            ? mentionState.start
            : el.selectionStart ?? text.length;
        const end =
          member && mentionState
            ? mentionState.end
            : el.selectionEnd ?? text.length;
        const prefix =
          start > 0 && !/\s/.test(text[start - 1] || '') && !member ? ' ' : '';
        const insertion = `${prefix}@${member ? `${member.name} ` : ''}`;
        const next = text.slice(0, start) + insertion + text.slice(end);
        const caret = start + insertion.length;
        setTextValue(next);
        setMentionState(null);
        requestAnimationFrame(() => {
          if (!editorRef.current) return;
          editorRef.current.focus();
          editorRef.current.setSelectionRange(caret, caret);
          if (!member) detectMention(editorRef.current);
        });
      },
      [detectMention, mentionState, setTextValue, text]
    );

    const drawWaveform = useCallback(() => {
      const canvas = waveCanvasRef.current;
      if (!canvas) return;
      const ctx2d = canvas.getContext('2d');
      if (!ctx2d) return;
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = window.devicePixelRatio || 1;
      const targetW = Math.round(width * ratio);
      const targetH = Math.round(height * ratio);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx2d.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx2d.clearRect(0, 0, width, height);
      ctx2d.lineWidth = 2;
      ctx2d.lineCap = 'round';
      ctx2d.strokeStyle = getColor('color-gray-300') || '#cccccc';
      const values = waveValuesRef.current;
      const count = Math.max(1, Math.floor(width / 5));
      for (let i = 0; i < count; i++) {
        const x = (width - (count - 1) * 5) / 2 + i * 5;
        const half = Math.max(0.25, values[values.length - count + i] || 0);
        ctx2d.globalAlpha = Math.min(1, (i + 1) / 6, (count - i) / 6);
        ctx2d.beginPath();
        ctx2d.moveTo(x, height / 2 - half);
        ctx2d.lineTo(x, height / 2 + half);
        ctx2d.stroke();
      }
    }, [getColor]);

    useEffect(() => {
      if (voicePhase !== 'recording' || !waveCanvasRef.current) return;
      const canvas = waveCanvasRef.current;
      drawWaveform();
      if (typeof ResizeObserver === 'undefined') return;
      const ro = new ResizeObserver(drawWaveform);
      ro.observe(canvas);
      return () => ro.disconnect();
    }, [drawWaveform, voicePhase]);

    const choiceFontFamilyKey = useMemo(() => {
      const families = new Set<string>();
      for (const opt of activeChoice?.options ?? []) {
        if (!opt.typography) continue;
        for (const raw of [
          opt.typography.brandFont,
          opt.typography.headingFont,
          opt.typography.bodyFont,
        ]) {
          const clean = sanitizeFontFamilyName(raw);
          if (clean && !SYSTEM_FONT_FAMILIES.has(clean)) families.add(clean);
        }
      }
      return [...families].sort().join('\u0000');
    }, [activeChoice?.options]);

    useEffect(() => {
      if (
        !loadGoogleFonts ||
        !choiceFontFamilyKey ||
        typeof document === 'undefined'
      ) {
        return;
      }
      const families = choiceFontFamilyKey.split('\u0000').filter(Boolean);
      if (families.length === 0) return;
      const params = families
        .map(
          (fam) =>
            `family=${encodeURIComponent(fam).replace(
              /%20/g,
              '+'
            )}:wght@400;600;700`
        )
        .join('&');
      const linkId = `appstudio-choice-fonts-${families
        .join('-')
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '')}`;
      if (document.getElementById(linkId)) return;
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?${params}&display=swap`;
      document.head.appendChild(link);
    }, [choiceFontFamilyKey, loadGoogleFonts]);

    const overLimit = maxLength !== undefined ? text.length - maxLength : 0;
    const isVoiceBusy = voicePhase !== 'idle';
    const blocked =
      disabled ||
      pendingUpload ||
      isVoiceBusy ||
      submitDisabled ||
      overLimit > 0 ||
      (!allowEmpty && !text.trim() && (required || !files.length));

    const submit = useCallback(
      (overrideText?: string, overrideFiles?: ChatAttachment[]) => {
        const finalText = overrideText ?? text;
        const finalFiles = overrideFiles ?? files;
        const over = maxLength !== undefined ? finalText.length - maxLength : 0;
        if (
          disabled ||
          pendingUpload ||
          isVoiceBusy ||
          submitDisabled ||
          over > 0 ||
          (!allowEmpty && !finalText.trim() && (required || !finalFiles.length))
        ) {
          return;
        }
        if (editorRef.current && !editorRef.current.reportValidity()) return;
        if (onSubmit) {
          void Promise.resolve(onSubmit(finalText, finalFiles))
            .then(() => {
              if (overrideFiles === undefined && finalFiles.length > 0) {
                setFilesValue([]);
              }
            })
            .catch(() => undefined);
        } else {
          editorRef.current?.form?.requestSubmit();
        }
      },
      [
        allowEmpty,
        disabled,
        files,
        isVoiceBusy,
        maxLength,
        onSubmit,
        pendingUpload,
        required,
        setFilesValue,
        submitDisabled,
        text,
      ]
    );

    const addFiles = useCallback(
      async (fileList: FileList | File[]) => {
        const picked = Array.from(fileList);
        if (!picked.length || disabled || uploadAbortRef.current || isVoiceBusy)
          return;
        const controller = new AbortController();
        uploadAbortRef.current = controller;
        setError('');
        setPendingUpload(true);

        try {
          if (files.length + picked.length > maxFiles) {
            throw new Error(`Joignez au maximum ${maxFiles} fichiers.`);
          }

          if (attachments) {
            if (!onUpload) {
              throw new Error('Transport de téléversement indisponible.');
            }
            for (const file of picked) {
              if (!file.size || file.size > maxFileSizeBytes) {
                throw new Error(
                  `Joignez un fichier non vide de ${Math.round(
                    maxFileSizeBytes / (1024 * 1024)
                  )} Mo maximum.`
                );
              }
              if (!acceptsExtension(acceptedExtensions, file)) {
                throw new Error(
                  'Choisissez un texte, un PDF, un PNG, un JPEG ou un WebP.'
                );
              }
            }

            const results = await Promise.allSettled(
              picked.map((file) =>
                onUpload(file, { signal: controller.signal })
              )
            );
            if (controller.signal.aborted) return;

            const uploaded = results
              .filter(
                (r): r is PromiseFulfilledResult<ChatAttachment> =>
                  r.status === 'fulfilled'
              )
              .map((r) => r.value);
            if (uploaded.length) {
              setFilesValue([...files, ...uploaded]);
            }
            const failed = results.flatMap((result, idx) => {
              if (result.status !== 'rejected') return [];
              const reason =
                result.reason instanceof TypeError
                  ? 'Vérifiez la connexion au Studio.'
                  : result.reason?.message || 'Import impossible.';
              return [`${picked[idx].name} · ${reason}`];
            });
            if (failed.length) reportError(failed.join(' '));
          } else {
            const limit = maxLength ?? 4000;
            const parts: string[] = [];
            for (const file of picked) {
              if (
                !acceptsExtension(textExtensions, file) ||
                file.size > limit * 4
              ) {
                throw new Error(
                  `Choisissez un fichier texte de ${limit} caractères maximum.`
                );
              }
              const part = (await file.text()).trim();
              if (!part || /[\0\ufffd]/.test(part)) {
                throw new Error('Texte vide ou illisible. Utilisez UTF-8.');
              }
              parts.push(part);
            }
            if (controller.signal.aborted) return;
            const next = [text, ...parts].filter(Boolean).join('\n');
            if (next.length > limit) {
              throw new Error(
                `Le texte dépasserait la limite de ${limit} caractères.`
              );
            }
            setTextValue(next);
          }
          editorRef.current?.focus();
        } catch (err) {
          if (!controller.signal.aborted) {
            reportError(
              err instanceof TypeError
                ? 'Import impossible. Vérifiez la connexion au Studio.'
                : err instanceof Error
                ? err.message
                : 'Import impossible.'
            );
          }
        } finally {
          uploadAbortRef.current = null;
          setPendingUpload(false);
        }
      },
      [
        acceptedExtensions,
        attachments,
        disabled,
        files,
        isVoiceBusy,
        maxFileSizeBytes,
        maxFiles,
        maxLength,
        onUpload,
        reportError,
        setFilesValue,
        setTextValue,
        text,
        textExtensions,
      ]
    );

    const startDictation = useCallback(async () => {
      if (disabled || pendingUpload || isVoiceBusy) return;
      if (!onTranscribe) {
        reportError(
          'La dictée vocale nécessite une connexion Studio compatible.'
        );
        return;
      }
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof AudioContext === 'undefined'
      ) {
        reportError('Microphone indisponible dans ce navigateur.');
        return;
      }

      setError('');
      setVoicePhase('initializing');
      setVoiceSeconds(0);
      waveValuesRef.current = [];

      const controller = new AbortController();
      voiceAbortRef.current = controller;

      const original = text;
      const selStart = editorRef.current?.selectionStart ?? original.length;
      const selEnd = editorRef.current?.selectionEnd ?? original.length;

      let ctx: AudioContext | null = null;
      let stream: MediaStream | null = null;
      let sourceNode: MediaStreamAudioSourceNode | null = null;
      let processorNode: AudioNode | null = null;
      let timerId: number | null = null;
      let inlineWorkletBlobUrl: string | null = null;
      const chunks: Float32Array[] = [];
      let totalSamples = 0;

      const cleanupAudio = () => {
        if (timerId !== null) window.clearInterval(timerId);
        try {
          sourceNode?.disconnect();
        } catch {}
        try {
          processorNode?.disconnect();
        } catch {}
        stream?.getTracks().forEach((track) => track.stop());
        ctx?.close().catch(() => {});
        if (inlineWorkletBlobUrl) {
          try {
            URL.revokeObjectURL(inlineWorkletBlobUrl);
          } catch {}
          inlineWorkletBlobUrl = null;
        }
      };

      voiceCleanupRef.current = cleanupAudio;

      try {
        ctx = new AudioContext();
        await ctx.resume();
        if (controller.signal.aborted) return cleanupAudio();

        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
          },
          video: false,
        });
        if (controller.signal.aborted) return cleanupAudio();

        sourceNode = ctx.createMediaStreamSource(stream);
        const pushChunk = (data: Float32Array) => {
          if (controller.signal.aborted) return;
          const copy = new Float32Array(data);
          chunks.push(copy);
          totalSamples += copy.length;
          let sum = 0;
          for (let i = 0; i < copy.length; i++) sum += copy[i] * copy[i];
          waveValuesRef.current.push(
            Math.min(10.5, Math.sqrt(sum / copy.length) * 145)
          );
          if (waveValuesRef.current.length > 512) waveValuesRef.current.shift();
          drawWaveform();
        };

        let workletLoaded = false;
        if (typeof AudioWorkletNode !== 'undefined' && ctx.audioWorklet) {
          const candidateUrls: string[] = [];
          if (recorderWorkletUrl) candidateUrls.push(recorderWorkletUrl);
          if (
            typeof Blob !== 'undefined' &&
            typeof URL?.createObjectURL === 'function'
          ) {
            inlineWorkletBlobUrl = URL.createObjectURL(
              new Blob([INLINE_PCM_WORKLET_SOURCE], {
                type: 'application/javascript',
              })
            );
            candidateUrls.push(inlineWorkletBlobUrl);
          }

          for (const url of candidateUrls) {
            try {
              await ctx.audioWorklet.addModule(url);
              if (!controller.signal.aborted) {
                const worklet = new AudioWorkletNode(ctx, 'studio-pcm');
                worklet.port.onmessage = (ev: MessageEvent<Float32Array>) =>
                  pushChunk(ev.data);
                sourceNode.connect(worklet);
                worklet.connect(ctx.destination);
                processorNode = worklet;
                workletLoaded = true;
              }
              break;
            } catch {
              workletLoaded = false;
            }
          }
        }

        if (!workletLoaded && typeof ctx.createScriptProcessor === 'function') {
          const scriptNode = ctx.createScriptProcessor(2048, 1, 1);
          scriptNode.onaudioprocess = (ev) => {
            const inputData = ev.inputBuffer.getChannelData(0);
            pushChunk(inputData);
          };
          sourceNode.connect(scriptNode);
          scriptNode.connect(ctx.destination);
          processorNode = scriptNode;
        }

        const startedAt = Date.now();
        setVoicePhase('recording');

        const finish = async (submitAfter = false) => {
          if (voiceAbortRef.current !== controller) return;
          stopVoiceRef.current = null;
          if (timerId !== null) window.clearInterval(timerId);
          try {
            sourceNode?.disconnect();
            processorNode?.disconnect();
          } catch {}
          stream?.getTracks().forEach((track) => track.stop());
          setVoicePhase('transcribing');

          try {
            const pcm = await encodeChunksToPcm16(
              ctx!.sampleRate,
              chunks,
              totalSamples
            );
            if (controller.signal.aborted) return;
            const result = await onTranscribe(pcm, {
              signal: controller.signal,
            });
            if (controller.signal.aborted) return;
            const transcript = result?.text?.trim();
            if (!transcript) {
              throw new Error('Aucune parole détectée.');
            }
            const { value: nextText, caret } = insertDictationText(
              original,
              selStart,
              selEnd,
              transcript
            );
            setPreviousBeforeVoice(original);
            setTextValue(nextText);
            cancelDictation();

            requestAnimationFrame(() => {
              if (editorRef.current) {
                editorRef.current.focus({ preventScroll: true });
                editorRef.current.setSelectionRange(caret, caret);
              }
              if (submitAfter && sendVoice && !submitDisabled) {
                submit(nextText, files);
              }
            });
          } catch (err) {
            if (!controller.signal.aborted) {
              reportError(
                err instanceof Error && err.message
                  ? err.message
                  : 'La transcription a échoué.'
              );
              cancelDictation();
            }
          }
        };

        stopVoiceRef.current = finish;

        timerId = window.setInterval(() => {
          const elapsed = Math.floor((Date.now() - startedAt) / 1000);
          setVoiceSeconds(elapsed);
          if (elapsed >= maxDictationSeconds) {
            void finish(false);
          }
        }, 400);
      } catch (err) {
        if (!controller.signal.aborted) {
          const nameErr = err instanceof Error ? err.name : '';
          reportError(
            nameErr === 'NotAllowedError'
              ? 'Autorisez le microphone dans le navigateur.'
              : 'Microphone non disponible.'
          );
          cancelDictation();
        }
      }
    }, [
      cancelDictation,
      disabled,
      drawWaveform,
      files,
      isVoiceBusy,
      maxDictationSeconds,
      onTranscribe,
      pendingUpload,
      recorderWorkletUrl,
      reportError,
      sendVoice,
      setTextValue,
      submit,
      submitDisabled,
      text,
    ]);

    useEffect(() => {
      if (!isVoiceBusy || typeof document === 'undefined') return;
      const handleEsc = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancelDictation();
        }
      };
      document.addEventListener('keydown', handleEsc);
      return () => document.removeEventListener('keydown', handleEsc);
    }, [cancelDictation, isVoiceBusy]);

    const attachLabel = attachments
      ? 'Joindre des fichiers'
      : 'Insérer un fichier texte';
    const voiceSupported =
      allowVoice === false ? false : allowVoice ?? Boolean(onTranscribe);

    return (
      <Vertical
        data-composer=""
        flexShrink={discussion ? 0 : undefined}
        width="100%"
        minWidth={0}
        gap={6}
        textAlign="left"
        fontWeight={400}
        aria-busy={pendingUpload || isVoiceBusy}
        data-uploading={pendingUpload ? 'true' : undefined}
        onDragOverCapture={(e: React.DragEvent) => {
          if (!e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          e.stopPropagation();
          setDragActive(true);
        }}
        onDragLeave={(e: React.DragEvent) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragActive(false);
          }
        }}
        onDropCapture={(e: React.DragEvent) => {
          setDragActive(false);
          if (!e.dataTransfer.files.length) return;
          e.preventDefault();
          e.stopPropagation();
          void addFiles(e.dataTransfer.files);
        }}
        onPasteCapture={(e: React.ClipboardEvent) => {
          if (!e.clipboardData.files.length) return;
          e.preventDefault();
          void addFiles(e.clipboardData.files);
        }}
      >
        {leftButtons ? (
          <Horizontal alignItems="center" gap={8} minWidth={0} maxWidth="100%">
            {leftButtons}
          </Horizontal>
        ) : null}

        <ChatAttachmentStrip
          files={files}
          disabled={disabled || pendingUpload}
          resolveAttachmentUrl={resolveAttachmentUrl}
          onRemove={(item) => {
            setError('');
            setFilesValue(files.filter((f) => f !== item));
          }}
        />

        {previousBeforeVoice !== null && !isVoiceBusy ? (
          <Horizontal alignItems="center" gap={8} data-testid="voice-draft-bar">
            <Text fontSize={12} color="color-blue-700" fontWeight={600}>
              Brouillon dicté
            </Text>
            <Button
              size="xs"
              variant="ghost"
              onClick={() => {
                const restored = previousBeforeVoice;
                setPreviousBeforeVoice(null);
                setTextValue(restored);
                editorRef.current?.focus();
              }}
            >
              Annuler la dictée
            </Button>
          </Horizontal>
        ) : null}

        {isVoiceBusy ? (
          <Horizontal
            {...PILL_SURFACE}
            data-voice-bar=""
            role="group"
            aria-label="Dictée en cours"
          >
            <CircleActionButton
              label="Annuler la dictée"
              onClick={cancelDictation}
            >
              <X size={17} />
            </CircleActionButton>
            <View flex={1} minWidth={0} marginHorizontal={12}>
              {voicePhase === 'recording' ? (
                <Horizontal alignItems="center" gap={8}>
                  <View
                    as="canvas"
                    ref={waveCanvasRef}
                    display="block"
                    flex={1}
                    width="100%"
                    height={26}
                    aria-hidden="true"
                  />
                  <Text
                    fontSize={12}
                    color="theme-muted"
                    fontVariantNumeric="tabular-nums"
                  >
                    {voiceSeconds} s / {maxDictationSeconds} s
                  </Text>
                </Horizontal>
              ) : (
                <Text
                  display="block"
                  fontSize={13}
                  color="theme-muted"
                  role="status"
                  textAlign="center"
                >
                  {voicePhase === 'initializing'
                    ? 'Microphone…'
                    : 'Transcription…'}
                </Text>
              )}
            </View>
            <CircleActionButton
              label="Arrêter la dictée"
              disabled={voicePhase !== 'recording'}
              data-voice-stop=""
              onClick={() => void stopVoiceRef.current?.(false)}
            >
              <Square size={10} fill="currentColor" />
            </CircleActionButton>
            <CircleActionButton
              label={
                sendVoice && !submitDisabled
                  ? 'Transcrire et envoyer'
                  : 'Insérer la dictée'
              }
              primary
              disabled={voicePhase !== 'recording'}
              data-voice-accept=""
              onClick={() =>
                void stopVoiceRef.current?.(
                  Boolean(sendVoice && !submitDisabled)
                )
              }
            >
              <ArrowUp size={18} strokeWidth={1.6} />
            </CircleActionButton>
          </Horizontal>
        ) : (
          <Responsive container>
            <Vertical
              {...PILL_SURFACE}
              ref={anchorRef}
              position="relative"
              alignItems="stretch"
              borderRadius={18}
              padding="12px 12px 10px"
              gap={8}
              media={{ xs: { padding: '9px 10px 8px', gap: 6 } }}
              borderColor={dragActive ? 'theme-secondary' : 'theme-border'}
              backgroundColor={dragActive ? 'color-blue-50' : 'theme-surface'}
            >
              <input
                ref={pickerRef}
                type="file"
                hidden
                multiple
                accept={(attachments
                  ? acceptedExtensions
                  : textExtensions
                ).join(',')}
                onChange={(e) => {
                  if (e.target.files) void addFiles(e.target.files);
                  e.target.value = '';
                }}
              />

              {activeChoice &&
              (activeChoice.options.length > 0 ||
                Boolean(activeChoice.onRevise)) ? (
                <InlineChoiceDeck
                  activeChoice={activeChoice}
                  disabled={disabled}
                />
              ) : null}

              {candidates.length > 0 && mentionMenu ? (
                <Vertical
                  id={listId}
                  role="listbox"
                  aria-label="Membres à mentionner"
                  position="absolute"
                  left={0}
                  zIndex={10}
                  top={mentionMenu.down ? 'calc(100% + 6px)' : undefined}
                  bottom={mentionMenu.down ? undefined : 'calc(100% + 6px)'}
                  width="min(100%, 300px)"
                  maxHeight={mentionMenu.height}
                  overflowY="auto"
                  overscrollBehavior="contain"
                  boxSizing="border-box"
                  padding={5}
                  backgroundColor="theme-surface"
                  borderRadius={14}
                  border="1px solid"
                  borderColor="theme-border"
                  boxShadow="0 6px 25px rgba(0, 0, 0, 0.08)"
                >
                  {candidates.map((member, index) => {
                    const resolvedAvatar = member.avatar
                      ? member.avatar.startsWith('/') ||
                        /^https?:\/\//i.test(member.avatar)
                        ? member.avatar
                        : resolveAvatarUrl?.(member.avatar)
                      : undefined;
                    return (
                      <Horizontal
                        key={member.id}
                        id={`${listId}-${index}`}
                        as="button"
                        type="button"
                        role="option"
                        tabIndex={-1}
                        aria-selected={index === mentionState?.index}
                        flexShrink={0}
                        onMouseDown={(e: React.MouseEvent) =>
                          e.preventDefault()
                        }
                        onClick={() => insertMention(member)}
                        alignItems="center"
                        gap={8}
                        padding="7px 10px"
                        border="none"
                        borderRadius={9}
                        color="theme-text"
                        fontFamily="inherit"
                        fontSize={14}
                        cursor="pointer"
                        backgroundColor={
                          index === mentionState?.index
                            ? 'color-blue-50'
                            : 'theme-surface'
                        }
                        _hover={{ backgroundColor: 'color-gray-100' }}
                      >
                        <Avatar
                          size="xs"
                          src={resolvedAvatar}
                          fallback={getInitials(member.name)}
                          views={{
                            container: {
                              width: 28,
                              height: 28,
                              borderRadius: '50%',
                              flexShrink: 0,
                            },
                            image: {
                              width: 28,
                              height: 28,
                              objectFit: 'cover',
                            },
                            fallback: { fontSize: 11 },
                          }}
                        />
                        <Text fontWeight={600} color="theme-text">
                          {member.name}
                        </Text>
                        {member.role ? (
                          <Text color="theme-muted" fontSize={12}>
                            {member.role}
                          </Text>
                        ) : null}
                      </Horizontal>
                    );
                  })}
                </Vertical>
              ) : null}

              <View
                as="textarea"
                ref={editorRef}
                data-chat-text=""
                id={inputId}
                name={name}
                aria-autocomplete={mentions.length ? 'list' : undefined}
                aria-controls={candidates.length ? listId : undefined}
                aria-activedescendant={
                  candidates.length && mentionState
                    ? `${listId}-${mentionState.index}`
                    : undefined
                }
                onBlur={() => setMentionState(null)}
                onClick={(e: React.MouseEvent<HTMLTextAreaElement>) =>
                  detectMention(e.currentTarget)
                }
                rows={discussion ? 2 : compact ? 1 : 3}
                value={text}
                readOnly={disabled}
                required={required}
                maxLength={maxLength}
                placeholder={placeholder}
                aria-label={inputLabel || placeholder}
                aria-keyshortcuts="Meta+Enter Control+Enter"
                display="block"
                width="100%"
                boxSizing="border-box"
                minWidth={0}
                fieldSizing="content"
                minHeight={discussion ? 44 : compact ? 32 : 66}
                maxHeight={
                  discussion ? 'min(144px, 18dvh)' : 'min(220px, 32dvh)'
                }
                overflowY="auto"
                resize="none"
                border="none"
                outline="none"
                backgroundColor="transparent"
                color="theme-text"
                padding="0 3px"
                margin={0}
                fontFamily="inherit"
                fontSize={15}
                lineHeight="22px"
                overflowWrap="anywhere"
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => {
                  const next = e.currentTarget.value;
                  setTextValue(next);
                  detectMention(e.currentTarget);
                }}
                onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                  if (e.nativeEvent.isComposing) return;
                  if (
                    candidates.length &&
                    mentionState &&
                    !e.shiftKey &&
                    !e.metaKey &&
                    !e.ctrlKey
                  ) {
                    if (
                      [
                        'Enter',
                        'Tab',
                        'ArrowDown',
                        'ArrowUp',
                        'Escape',
                      ].includes(e.key)
                    ) {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.key === 'Escape') {
                        setMentionState(null);
                        return;
                      }
                      if (e.key === 'Enter' || e.key === 'Tab') {
                        insertMention(candidates[mentionState.index]);
                        return;
                      }
                      const nextIndex =
                        (mentionState.index +
                          (e.key === 'ArrowDown' ? 1 : -1) +
                          candidates.length) %
                        candidates.length;
                      setMentionState({ ...mentionState, index: nextIndex });
                      document
                        .getElementById(`${listId}-${nextIndex}`)
                        ?.scrollIntoView({ block: 'nearest' });
                      return;
                    }
                  }
                  if (
                    mentionState &&
                    ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
                  ) {
                    setMentionState(null);
                  }
                  if (
                    e.key === 'Enter' &&
                    !e.nativeEvent.isComposing &&
                    !e.shiftKey &&
                    !working &&
                    (submitOnEnter || e.ctrlKey || e.metaKey)
                  ) {
                    e.preventDefault();
                    submit();
                  }
                }}
              />

              <Horizontal alignItems="center" gap={8} minWidth={0}>
                <CircleActionButton
                  label={attachLabel}
                  disabled={
                    disabled || pendingUpload || files.length >= maxFiles
                  }
                  title={
                    attachments
                      ? `Joindre jusqu’à ${maxFiles} fichiers · ${Math.round(
                          maxFileSizeBytes / (1024 * 1024)
                        )} Mo chacun · texte, PDF ou image`
                      : attachLabel
                  }
                  onClick={() => pickerRef.current?.click()}
                >
                  <Plus size={18} />
                </CircleActionButton>

                {mentions.length > 0 ? (
                  <CircleActionButton
                    label="Mentionner un ou plusieurs membres"
                    disabled={disabled || pendingUpload}
                    border="none"
                    onClick={() => insertMention()}
                  >
                    <AtSign size={18} />
                  </CircleActionButton>
                ) : null}

                {tools}
                <View flex={1} />

                {voiceSupported ? (
                  <CircleActionButton
                    label={micLabel}
                    data-mic=""
                    disabled={disabled || pendingUpload}
                    title={`Dicter · ${maxDictationSeconds} secondes maximum`}
                    border="none"
                    onClick={() => void startDictation()}
                  >
                    <Mic size={18} />
                  </CircleActionButton>
                ) : null}

                {working ? (
                  <Horizontal alignItems="center" gap={8} data-chat-working="">
                    <Horizontal alignItems="center" gap={6}>
                      <View
                        width={7}
                        height={7}
                        borderRadius={999}
                        backgroundColor="color-blue-600"
                        flexShrink={0}
                        aria-hidden="true"
                      />
                      <Text
                        fontSize={12}
                        fontWeight={500}
                        color="theme-muted"
                        whiteSpace="nowrap"
                      >
                        {workingLabel || 'Traitement en cours…'}
                      </Text>
                    </Horizontal>
                    <CircleActionButton
                      label={stopLabel}
                      primary
                      data-chat-stop=""
                      disabled={false}
                      backgroundColor="color-gray-900"
                      _hover={{ backgroundColor: 'color-red-600' }}
                      onClick={() => void onStop?.()}
                    >
                      <Square size={11} fill="currentColor" strokeWidth={0} />
                    </CircleActionButton>
                  </Horizontal>
                ) : (
                  <CircleActionButton
                    label={submitLabel}
                    primary
                    data-chat-submit=""
                    disabled={blocked}
                    onClick={() => submit()}
                  >
                    <ArrowUp size={18} strokeWidth={1.8} />
                  </CircleActionButton>
                )}
              </Horizontal>
            </Vertical>
          </Responsive>
        )}

        {pendingUpload ? (
          <Text role="status" fontSize={13} color="theme-muted">
            Import en cours…
          </Text>
        ) : null}

        {error || overLimit > 0 ? (
          <Text
            role="alert"
            fontSize={13}
            color="theme-error"
            overflowWrap="anywhere"
          >
            {error ||
              `Retirez ${overLimit} caractère${
                overLimit > 1 ? 's' : ''
              } avant l’envoi.`}
          </Text>
        ) : null}
      </Vertical>
    );
  }
);

ChatComposer.displayName = 'ChatComposer';
