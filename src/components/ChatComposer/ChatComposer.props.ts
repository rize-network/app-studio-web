import type React from 'react';

export interface ChatAttachment {
  id: string;
  name: string;
  size: number;
  type?: string;
  readable?: boolean;
  text?: string;
  href?: string;
}

export interface ChatMentionMember {
  id: string;
  name: string;
  role?: string;
  avatar?: string;
}

export interface ChatChoiceTypography {
  brandFont: string;
  headingFont: string;
  bodyFont: string;
  brandName?: string;
  headingSample?: string;
  bodySample?: string;
  styleLabel?: string;
}

export interface ChatChoiceOption {
  id?: string;
  value: string;
  title: string;
  description?: string;
  emoji?: string;
  recommended?: boolean;
  concreteExample?: string;
  successSignal?: string;
  colors?: ReadonlyArray<string>;
  previewKind?: 'palette' | 'typography' | 'symbol' | 'svg-logo';
  typography?: ChatChoiceTypography;
  markType?: string;
  svgUrl?: string;
  accentColor?: string;
}

export interface ChatActiveChoice {
  question: string;
  why?: string;
  stepLabel?: string;
  workerName?: string;
  workerAvatar?: string;
  questionIndex?: number;
  questionCount?: number;
  onPrevQuestion?: () => void;
  onNextQuestion?: () => void;
  onDefer?: () => void;
  deferLabel?: string;
  options: ReadonlyArray<ChatChoiceOption>;
  multiple?: boolean;
  minSelections?: number;
  maxSelections?: number;
  selectedIds?: ReadonlyArray<string>;
  onSelect: (option: ChatChoiceOption) => void | Promise<void>;
  onConfirm?: () => void | Promise<void>;
  confirmLabel?: string;
  onRevise?: () => void | Promise<void>;
  reviseLabel?: string;
  revising?: boolean;
  disabled?: boolean;
}

export type ChoiceCardLayoutKind =
  | 'svg-logo'
  | 'typography'
  | 'palette'
  | 'standard';

export interface InlineChoiceDeckProps {
  activeChoice: ChatActiveChoice;
  disabled?: boolean;
}

export interface ChatAttachmentsProps {
  files?: ChatAttachment[];
  resolveAttachmentUrl?: (item: ChatAttachment) => string | undefined;
}

export interface ChatComposerHandle {
  focus: () => void;
  cancelDictation: () => void;
}

export interface ChatComposerProps {
  value?: string;
  defaultValue?: string;
  onChange?: (text: string) => void;
  onSubmit?: (text: string, files: ChatAttachment[]) => void | Promise<void>;
  onDraftChange?: (draft: { text: string; files: ChatAttachment[] }) => void;
  name?: string;
  placeholder?: string;
  inputLabel?: string;
  submitLabel?: string;
  micLabel?: string;
  disabled?: boolean;
  submitDisabled?: boolean;
  working?: boolean;
  workingLabel?: string;
  stopLabel?: string;
  onStop?: () => void | Promise<void>;
  maxLength?: number;
  submitOnEnter?: boolean;
  compact?: boolean;
  discussion?: boolean;
  tools?: React.ReactNode;
  leftButtons?: React.ReactNode;
  inputId?: string;
  required?: boolean;
  attachments?: boolean;
  initialFiles?: ChatAttachment[];
  onFiles?: (files: ChatAttachment[]) => void;
  maxFiles?: number;
  maxFileSizeBytes?: number;
  acceptedExtensions?: ReadonlyArray<string>;
  textExtensions?: ReadonlyArray<string>;
  allowEmpty?: boolean;
  sendVoice?: boolean;
  allowVoice?: boolean;
  maxDictationSeconds?: number;
  recorderWorkletUrl?: string;
  mentions?: ChatMentionMember[];
  activeChoice?: ChatActiveChoice | null;
  loadGoogleFonts?: boolean;
  resolveAttachmentUrl?: (item: ChatAttachment) => string | undefined;
  resolveAvatarUrl?: (avatar: string) => string | undefined;
  onUpload?: (
    file: File,
    opts: { signal: AbortSignal }
  ) => Promise<ChatAttachment>;
  onTranscribe?: (
    pcmInt16Buffer: ArrayBuffer,
    opts: { signal: AbortSignal }
  ) => Promise<{ text?: string }>;
  /**
   * Optional native/custom file picker callback (used on React Native or custom bridges).
   */
  onPickFiles?: () => Promise<ChatAttachment[]> | void;
  /**
   * Optional native/custom voice dictation trigger (used on React Native or custom bridges).
   */
  onVoiceCapture?: () => Promise<{ text?: string } | void> | void;
  onError?: (message: string) => void;
}
