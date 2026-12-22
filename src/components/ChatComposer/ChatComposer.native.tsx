import React, {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { TextInput, TouchableOpacity } from 'react-native';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import type {
  ChatAttachment,
  ChatAttachmentsProps,
  ChatComposerHandle,
  ChatComposerProps,
  InlineChoiceDeckProps,
} from './ChatComposer.props';
import { useChatComposerLabels } from './ChatComposer.labels';
import { insertDictationText } from './ChatComposer.utils';

export const ChatAttachments: React.FC<ChatAttachmentsProps> = ({ files }) => {
  if (!files?.length) return null;
  return (
    <Horizontal gap={6} flexWrap="wrap">
      {files.map((item) => (
        <View
          key={item.id}
          padding="6px 10px"
          borderRadius={10}
          backgroundColor="color-gray-100"
        >
          <Text fontSize={13} color="theme-text">
            {item.name}
          </Text>
        </View>
      ))}
    </Horizontal>
  );
};

export const InlineChoiceDeck: React.FC<InlineChoiceDeckProps> = ({
  activeChoice,
  disabled = false,
}) => {
  return (
    <Vertical
      gap={6}
      paddingBottom={8}
      borderBottom="1px solid"
      borderColor="theme-border"
    >
      <Text fontSize={14} fontWeight={700} color="theme-text">
        {activeChoice.question}
      </Text>
      {activeChoice.why ? (
        <Text fontSize={12} color="theme-muted">
          {activeChoice.why}
        </Text>
      ) : null}
      {activeChoice.options.map((opt, idx) => (
        <TouchableOpacity
          key={opt.id || `${opt.value}-${idx}`}
          disabled={disabled || activeChoice.disabled}
          onPress={() => void activeChoice.onSelect(opt)}
        >
          <Vertical
            padding="9px 11px"
            borderRadius={12}
            border="1px solid"
            borderColor="theme-border"
            backgroundColor="theme-canvas"
            gap={2}
          >
            <Text fontSize={13.5} fontWeight={700} color="theme-text">
              {opt.title}
            </Text>
            {opt.description ? (
              <Text fontSize={12} color="theme-muted">
                {opt.description}
              </Text>
            ) : null}
          </Vertical>
        </TouchableOpacity>
      ))}
    </Vertical>
  );
};

export const ChatComposer = forwardRef<ChatComposerHandle, ChatComposerProps>(
  function ChatComposerNative(
    {
      value,
      defaultValue = '',
      onChange,
      onSubmit,
      onDraftChange,
      placeholder,
      submitLabel,
      micLabel,
      disabled = false,
      submitDisabled = false,
      working = false,
      stopLabel,
      labels: given,
      onStop,
      maxLength,
      initialFiles = [],
      onFiles,
      allowEmpty = false,
      allowVoice,
      activeChoice = null,
      onPickFiles,
      onVoiceCapture,
      onError,
    },
    ref
  ) {
    const labels = useChatComposerLabels(given);
    const [draft, setDraft] = useState(defaultValue);
    const [files, setFiles] = useState<ChatAttachment[]>(initialFiles);
    const [capturingVoice, setCapturingVoice] = useState(false);
    const inputRef = useRef<TextInput>(null);
    const text = value ?? draft;

    const setTextValue = useCallback(
      (nextText: string, nextFiles = files) => {
        if (value === undefined) setDraft(nextText);
        onChange?.(nextText);
        onDraftChange?.({ text: nextText, files: nextFiles });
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

    useImperativeHandle(
      ref,
      () => ({
        focus: () => inputRef.current?.focus(),
        cancelDictation: () => setCapturingVoice(false),
      }),
      []
    );

    const blocked =
      disabled ||
      submitDisabled ||
      capturingVoice ||
      (!allowEmpty && !text.trim() && !files.length);

    const handleSend = useCallback(() => {
      if (blocked || !onSubmit) return;
      void Promise.resolve(onSubmit(text, files)).then(() => {
        if (files.length > 0) setFilesValue([]);
      });
    }, [blocked, files, onSubmit, setFilesValue, text]);

    const handleAttach = useCallback(async () => {
      if (!onPickFiles || disabled) return;
      try {
        const picked = await onPickFiles();
        if (Array.isArray(picked) && picked.length > 0) {
          setFilesValue([...files, ...picked]);
        }
      } catch (err) {
        onError?.(err instanceof Error ? err.message : labels.uploadFailed);
      }
    }, [disabled, files, labels, onError, onPickFiles, setFilesValue]);

    const handleVoice = useCallback(async () => {
      if (!onVoiceCapture || disabled || capturingVoice) return;
      setCapturingVoice(true);
      try {
        const res = await onVoiceCapture();
        const phrase = res?.text?.trim();
        if (phrase) {
          const { value: nextText } = insertDictationText(
            text,
            text.length,
            text.length,
            phrase,
            labels.spaceBeforeMarks
          );
          setTextValue(nextText);
        }
      } catch (err) {
        onError?.(
          err instanceof Error ? err.message : labels.transcriptionFailed
        );
      } finally {
        setCapturingVoice(false);
      }
    }, [
      capturingVoice,
      disabled,
      labels,
      onError,
      onVoiceCapture,
      setTextValue,
      text,
    ]);

    return (
      <Vertical
        width="100%"
        gap={6}
        padding={10}
        borderRadius={18}
        border="1px solid"
        borderColor="theme-border"
        backgroundColor="theme-surface"
      >
        {activeChoice && activeChoice.options.length > 0 ? (
          <InlineChoiceDeck activeChoice={activeChoice} disabled={disabled} />
        ) : null}

        <ChatAttachments files={files} />

        <TextInput
          ref={inputRef}
          value={text}
          editable={!disabled}
          multiline
          maxLength={maxLength}
          placeholder={placeholder}
          onChangeText={(next) => setTextValue(next)}
        />

        <Horizontal alignItems="center" justifyContent="space-between" gap={8}>
          <Horizontal alignItems="center" gap={8}>
            {onPickFiles ? (
              <TouchableOpacity
                disabled={disabled}
                onPress={() => void handleAttach()}
              >
                <Text fontSize={13} color="theme-text">
                  {labels.attachFile}
                </Text>
              </TouchableOpacity>
            ) : null}
            {allowVoice !== false && onVoiceCapture ? (
              <TouchableOpacity
                disabled={disabled || capturingVoice}
                onPress={() => void handleVoice()}
              >
                <Text fontSize={13} color="theme-text">
                  {capturingVoice ? labels.listening : micLabel ?? labels.mic}
                </Text>
              </TouchableOpacity>
            ) : null}
          </Horizontal>

          {working ? (
            <TouchableOpacity onPress={() => void onStop?.()}>
              <Text fontSize={13} fontWeight={600} color="theme-error">
                {stopLabel ?? labels.stopShort}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity disabled={blocked} onPress={handleSend}>
              <Text
                fontSize={13}
                fontWeight={600}
                color={blocked ? 'theme-muted' : 'theme-primary'}
              >
                {submitLabel ?? labels.submit}
              </Text>
            </TouchableOpacity>
          )}
        </Horizontal>
      </Vertical>
    );
  }
);

ChatComposer.displayName = 'ChatComposer';
