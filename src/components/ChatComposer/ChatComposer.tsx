import React, {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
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
import { AnchoredLayer } from '../AnchoredLayer';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import {
  ContextChip,
  ContextPicker,
  contextKey,
  findMention,
  foldText,
  useContextOptions,
  type ContextItem,
  type ContextSource,
} from '../ContextPicker';
import { ChatAttachmentStrip, CircleActionButton } from './ChatAttachments';
import type {
  ChatAttachment,
  ChatComposerHandle,
  ChatComposerProps,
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
  getInitials,
  insertDictationText,
  sanitizeFontFamilyName,
} from './ChatComposer.utils';
import { InlineChoiceDeck } from './InlineChoiceDeck';

const MEMBER = 'member';
const NO_ITEMS: ReadonlyArray<ContextItem> = [];
const NO_SOURCES: ReadonlyArray<ContextSource> = [];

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

/** On a single line, every button is as tall as the line. */
const INLINE_BUTTON = {
  width: 38,
  height: 38,
  border: 'none',
  media: {},
} as const;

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
      inline = false,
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
      contextSources = NO_SOURCES,
      contextItems,
      onContextChange,
      onContextPreview,
      clearOnSubmit,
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
    const [mentionFilter, setMentionFilter] = useState<string | null>(null);
    const [ownContext, setOwnContext] =
      useState<ReadonlyArray<ContextItem>>(NO_ITEMS);
    /** Members chosen in the menu: their name stays in the text, their id is sent with it. */
    const named = useRef(new Map<string, ContextItem>());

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
    const context = contextItems ?? ownContext;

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

    const setContextValue = useCallback(
      (next: ContextItem[]) => {
        if (contextItems === undefined) setOwnContext(next);
        onContextChange?.(next);
      },
      [contextItems, onContextChange]
    );

    const memberKey = mentions
      .map(({ id, name: label, role, avatar }) =>
        [id, label, role, avatar].join('\u0001')
      )
      .join('\u0000');
    const sources = useMemo<ReadonlyArray<ContextSource>>(
      () =>
        mentions.length
          ? [
              ...contextSources,
              {
                id: 'members',
                label: 'Équipe',
                limit: contextSources.length ? 6 : 50,
                items: mentions.map((member) => ({
                  id: member.id,
                  kind: MEMBER,
                  label: member.name,
                  detail: member.role,
                  data: { member },
                })),
              },
            ]
          : contextSources,
      // `memberKey` stands for the members: callers often rebuild the list at each render.
      [memberKey, contextSources]
    );
    const canMention = sources.length > 0;

    const options = useContextOptions({
      sources,
      query: mentionState?.query ?? '',
      open: mentionState !== null,
      filter: mentionFilter,
      exclude: context,
    });
    const candidates = options.items;
    const menuOpen =
      mentionState !== null &&
      (candidates.length > 0 ||
        // Nothing found: the menu stays while a filter or a search explains it, never in the way of a sentence.
        (!mentionState.query.includes(' ') &&
          (mentionFilter !== null ||
            options.loading ||
            options.failed.length > 0)));
    const activeIndex = Math.min(
      mentionState?.index ?? 0,
      Math.max(0, candidates.length - 1)
    );

    const closeMentions = useCallback(() => {
      setMentionState(null);
      setMentionFilter(null);
      onContextPreview?.(null);
    }, [onContextPreview]);

    const detectMention = useCallback(
      (el: HTMLTextAreaElement | null) => {
        const found =
          el && canMention
            ? findMention(el.value, el.selectionStart ?? el.value.length)
            : null;
        const done =
          found &&
          [...named.current.values()].some(
            (item) =>
              foldText(found.query).trim() === foldText(item.label).trim()
          );
        if (!found || done) {
          closeMentions();
          return;
        }
        setMentionState({ ...found, index: 0 });
      },
      [canMention, closeMentions]
    );

    const insertMention = useCallback(
      (item?: ContextItem) => {
        const el = editorRef.current;
        if (!el) return;
        const replaced = item && mentionState;
        const start = replaced
          ? mentionState.start
          : el.selectionStart ?? text.length;
        const end = replaced
          ? mentionState.end
          : el.selectionEnd ?? text.length;
        let insertion = '';
        if (!item) {
          insertion = `${start > 0 && !/\s/.test(text[start - 1]) ? ' ' : ''}@`;
        } else if (item.kind === MEMBER) {
          insertion = `@${item.label} `;
          named.current.set(item.id, item);
        } else {
          setContextValue([...context, item]);
        }
        const next = text.slice(0, start) + insertion + text.slice(end);
        const caret = start + insertion.length;
        setTextValue(next);
        closeMentions();
        requestAnimationFrame(() => {
          if (!editorRef.current) return;
          editorRef.current.focus();
          editorRef.current.setSelectionRange(caret, caret);
          if (!item) detectMention(editorRef.current);
        });
      },
      [
        closeMentions,
        context,
        detectMention,
        mentionState,
        setContextValue,
        setTextValue,
        text,
      ]
    );

    useImperativeHandle(
      ref,
      () => ({
        focus: () => editorRef.current?.focus(),
        cancelDictation,
        openMentions: () => insertMention(),
      }),
      [cancelDictation, insertMention]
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
          const pointed = [
            ...context,
            ...[...named.current.values()].filter((item) =>
              finalText.includes(`@${item.label}`)
            ),
          ];
          setError('');
          // The call is inside the promise: a handler that throws at once is told like one that rejects.
          void Promise.resolve()
            .then(() =>
              pointed.length
                ? onSubmit(finalText, finalFiles, pointed)
                : onSubmit(finalText, finalFiles)
            )
            .then(() => {
              named.current.clear();
              if (finalFiles.length > 0) {
                setFiles((current) =>
                  current.filter((file) => !finalFiles.includes(file))
                );
                onFiles?.([]);
              }
              if (contextItems === undefined) setOwnContext(NO_ITEMS);
              if (clearOnSubmit ?? value === undefined) {
                // What was typed while the message was leaving is kept.
                if (editorRef.current?.value === finalText)
                  setTextValue('', []);
              } else if (finalFiles.length > 0) {
                onDraftChange?.({ text: finalText, files: [] });
              }
            })
            .catch((reason) => {
              reportError(
                reason instanceof Error && reason.message
                  ? reason.message
                  : 'Message non envoyé. Réessayez.'
              );
            });
        } else {
          editorRef.current?.form?.requestSubmit();
        }
      },
      [
        allowEmpty,
        disabled,
        files,
        isVoiceBusy,
        clearOnSubmit,
        context,
        contextItems,
        maxLength,
        onDraftChange,
        onFiles,
        onSubmit,
        pendingUpload,
        reportError,
        required,
        setTextValue,
        submitDisabled,
        text,
        value,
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
            <View
              display="flex"
              {...PILL_SURFACE}
              ref={anchorRef}
              position="relative"
              alignItems={inline ? 'flex-end' : 'stretch'}
              flexDirection={inline ? 'row' : 'column'}
              flexWrap={inline ? 'wrap' : 'nowrap'}
              borderRadius={18}
              padding={inline ? 8 : '12px 12px 10px'}
              gap={inline ? 4 : 8}
              media={inline ? {} : { xs: { padding: '9px 10px 8px', gap: 6 } }}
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
                <View width="100%" minWidth={0}>
                  <InlineChoiceDeck
                    activeChoice={activeChoice}
                    disabled={disabled}
                  />
                </View>
              ) : null}

              {context.length > 0 ? (
                <Horizontal
                  role="list"
                  aria-label="Contexte du message"
                  gap={6}
                  flexWrap={inline ? 'nowrap' : 'wrap'}
                  minWidth={0}
                  width={inline && context.length === 1 ? 'auto' : '100%'}
                  // One thing sits on the line, before the words. Several take a line of their own.
                  style={
                    !inline
                      ? undefined
                      : context.length > 1
                      ? { overflowX: 'auto', scrollbarWidth: 'none' }
                      : {
                          order: 1,
                          maxWidth: '62%',
                          minHeight: 38,
                          overflowX: 'auto',
                          scrollbarWidth: 'none',
                        }
                  }
                >
                  {context.map((item) => (
                    <ContextChip
                      key={contextKey(item)}
                      item={item}
                      onPreview={onContextPreview}
                      onRemove={
                        disabled
                          ? undefined
                          : () => {
                              onContextPreview?.(null);
                              setContextValue(
                                context.filter((entry) => entry !== item)
                              );
                              editorRef.current?.focus();
                            }
                      }
                    />
                  ))}
                </Horizontal>
              ) : null}

              <AnchoredLayer
                anchor={anchorRef}
                open={menuOpen}
                side="top"
                offset={6}
                onClose={closeMentions}
                data-mention-menu=""
                width={contextSources.length ? 400 : 300}
                maxHeight={380}
                backgroundColor="theme-surface"
                borderRadius={14}
                border="1px solid"
                borderColor="theme-border"
                boxShadow="0 12px 36px rgba(0, 0, 0, 0.16)"
              >
                <ContextPicker
                  listId={listId}
                  sources={sources}
                  groups={options.groups}
                  loading={options.loading}
                  failed={options.failed}
                  activeIndex={activeIndex}
                  filter={mentionFilter}
                  onFilter={(next) => {
                    setMentionFilter(next);
                    setMentionState((prev) => prev && { ...prev, index: 0 });
                  }}
                  onSelect={insertMention}
                  onActivate={(index) =>
                    setMentionState((prev) => prev && { ...prev, index })
                  }
                  onPreview={onContextPreview}
                  renderGlyph={(item) => {
                    const avatar = mentions.find(
                      (member) => item.kind === MEMBER && member.id === item.id
                    )?.avatar;
                    if (item.kind !== MEMBER) return null;
                    return (
                      <Avatar
                        size="xs"
                        src={
                          !avatar || /^(\/|https?:\/\/)/i.test(avatar)
                            ? avatar
                            : resolveAvatarUrl?.(avatar)
                        }
                        fallback={getInitials(item.label)}
                        views={{
                          container: {
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            flexShrink: 0,
                          },
                          image: { width: 28, height: 28, objectFit: 'cover' },
                          fallback: { fontSize: 11 },
                        }}
                      />
                    );
                  }}
                />
              </AnchoredLayer>

              <View
                as="textarea"
                ref={editorRef}
                data-chat-text=""
                id={inputId}
                name={name}
                aria-autocomplete={canMention ? 'list' : undefined}
                aria-controls={menuOpen ? listId : undefined}
                aria-activedescendant={
                  menuOpen && candidates.length
                    ? `${listId}-${activeIndex}`
                    : undefined
                }
                onBlur={closeMentions}
                onClick={(e: React.MouseEvent<HTMLTextAreaElement>) =>
                  detectMention(e.currentTarget)
                }
                rows={discussion ? 2 : compact || inline ? 1 : 3}
                value={text}
                readOnly={disabled}
                required={required}
                maxLength={maxLength}
                placeholder={placeholder}
                aria-label={inputLabel || placeholder}
                aria-keyshortcuts="Meta+Enter Control+Enter"
                display="block"
                width={inline ? 0 : '100%'}
                boxSizing="border-box"
                minWidth={0}
                style={
                  {
                    fieldSizing: 'content',
                    // One line: the tools stay before the text, the microphone and the arrow after.
                    ...(inline ? { flex: '1 1 90px', order: 1 } : {}),
                  } as React.CSSProperties
                }
                minHeight={discussion ? 44 : inline ? 38 : compact ? 32 : 66}
                maxHeight={
                  discussion ? 'min(144px, 18dvh)' : 'min(220px, 32dvh)'
                }
                overflowY="auto"
                resize="none"
                border="none"
                outline="none"
                backgroundColor="transparent"
                color="theme-text"
                padding={inline ? '8px 6px' : '0 3px'}
                margin={0}
                fontFamily="inherit"
                fontSize={inline ? 16 : 15}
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
                    menuOpen &&
                    mentionState &&
                    !e.shiftKey &&
                    !e.metaKey &&
                    !e.ctrlKey
                  ) {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      closeMentions();
                      return;
                    }
                    if (
                      candidates.length &&
                      ['Enter', 'Tab', 'ArrowDown', 'ArrowUp'].includes(e.key)
                    ) {
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.key === 'Enter' || e.key === 'Tab') {
                        insertMention(candidates[activeIndex]);
                        return;
                      }
                      const nextIndex =
                        (activeIndex +
                          (e.key === 'ArrowDown' ? 1 : -1) +
                          candidates.length) %
                        candidates.length;
                      setMentionState({ ...mentionState, index: nextIndex });
                      onContextPreview?.(candidates[nextIndex]);
                      document
                        .getElementById(`${listId}-${nextIndex}`)
                        ?.scrollIntoView?.({ block: 'nearest' });
                      return;
                    }
                  }
                  if (
                    e.key === 'Backspace' &&
                    context.length &&
                    !e.currentTarget.value
                  ) {
                    e.preventDefault();
                    setContextValue(context.slice(0, -1));
                    return;
                  }
                  if (
                    mentionState &&
                    ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)
                  ) {
                    closeMentions();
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

              <View
                alignItems="center"
                gap={8}
                minWidth={0}
                display={inline ? 'contents' : 'flex'}
              >
                <CircleActionButton
                  {...(inline ? INLINE_BUTTON : {})}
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

                {canMention ? (
                  <CircleActionButton
                    {...(inline ? INLINE_BUTTON : {})}
                    label={
                      contextSources.length
                        ? 'Citer un élément, un média ou un membre (@)'
                        : 'Mentionner un ou plusieurs membres'
                    }
                    disabled={disabled || pendingUpload}
                    border="none"
                    onClick={() => insertMention()}
                  >
                    <AtSign size={18} />
                  </CircleActionButton>
                ) : null}

                {tools}
                {inline ? null : <View flex={1} />}

                <Horizontal
                  alignItems="center"
                  gap={8}
                  flexShrink={0}
                  style={{ order: 2 }}
                >
                  {voiceSupported ? (
                    <CircleActionButton
                      {...(inline ? INLINE_BUTTON : {})}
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
                    <Horizontal
                      alignItems="center"
                      gap={8}
                      data-chat-working=""
                    >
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
                          // On one line, a long status would push the bar onto a second one.
                          {...(inline
                            ? {
                                maxWidth: 200,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                title: workingLabel,
                              }
                            : {})}
                        >
                          {workingLabel || 'Traitement en cours…'}
                        </Text>
                      </Horizontal>
                      <CircleActionButton
                        {...(inline ? INLINE_BUTTON : {})}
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
                      {...(inline ? INLINE_BUTTON : {})}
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
              </View>
            </View>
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
