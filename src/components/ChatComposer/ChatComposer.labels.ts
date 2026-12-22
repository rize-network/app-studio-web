import { useMemo } from 'react';
import type { ContextPickerLabels } from '../ContextPicker';

/** Every text the composer writes by itself. Sizes are in megabytes, unless said otherwise. */
export interface ChatComposerLabels {
  /** The props `submitLabel`, `micLabel`, `stopLabel` and `workingLabel` win over the next four. */
  submit: string;
  mic: string;
  stop: string;
  working: string;
  /** `stop` where the button is a word and not an icon: React Native. */
  stopShort: string;
  submitFailed: string;
  overLimit: (extra: number) => string;

  // Files
  attach: string;
  /** Written on the button. React Native. */
  attachFile: string;
  attachHint: (maxFiles: number, maxSize: number) => string;
  /** The same button without `attachments`: the file goes into the text. */
  insertTextFile: string;
  /** The list of the files joined to the message. */
  files: string;
  fileSize: (kilobytes: number) => string;
  excerpt: string;
  excerptHint: string;
  notAnalyzed: string;
  notAnalyzedHint: string;
  removeFile: (name: string) => string;
  downloadFile: (name: string) => string;
  uploading: string;
  uploadFailed: string;
  uploadOffline: string;
  uploadUnavailable: string;
  /** Why one file failed, after its name. */
  checkConnection: string;
  tooManyFiles: (maxFiles: number) => string;
  invalidFileSize: (maxSize: number) => string;
  invalidFileType: string;
  invalidTextFile: (maxLength: number) => string;
  unreadableText: string;
  textTooLong: (maxLength: number) => string;

  // Dictation
  micHint: (maxSeconds: number) => string;
  dictating: string;
  micStarting: string;
  /** While the voice is captured. React Native. */
  listening: string;
  transcribing: string;
  cancelDictation: string;
  stopDictation: string;
  insertDictation: string;
  sendDictation: string;
  /** Put a space before ? and ! in dictated text, as French does. */
  spaceBeforeMarks: boolean;
  /** Above the text once the dictation is in it, with the button that takes it out. */
  dictated: string;
  undoDictation: string;
  dictationUnavailable: string;
  dictationTooShort: string;
  noSpeech: string;
  transcriptionFailed: string;
  micUnsupported: string;
  micDenied: string;
  micUnavailable: string;

  // What the message is about
  mention: string;
  mentionMembers: string;
  members: string;
  context: string;
  removeContext: string;
  /** The `@` menu. A text that is not given stays the one of `CONTEXT_PICKER_LABELS`. */
  picker?: Partial<ContextPickerLabels>;

  // Choices. `deferLabel`, `reviseLabel` and `confirmLabel` of `activeChoice` win over these.
  defer: string;
  revise: string;
  confirm: string;
  previousQuestion: string;
  nextQuestion: string;
  questionPosition: (position: number, count: number) => string;
  recommended: string;
  example: (text: string) => string;
  sampleBrand: string;
  sampleHeading: string;
  sampleBody: string;
  fonts: (brand: string, heading: string, body: string) => string;
  selected: (count: number) => string;
  /** When an exact number of choices is asked. `remaining` is 0 once it is reached. */
  selectedOf: (count: number, total: number, remaining: number) => string;
  revising: string;
  noChoices: string;
}

export const CHAT_COMPOSER_LABELS: ChatComposerLabels = {
  submit: 'Send',
  mic: 'Dictate',
  stop: 'Stop generating',
  working: 'Working…',
  stopShort: 'Stop',
  submitFailed: 'Message not sent. Try again.',
  overLimit: (extra) =>
    `Remove ${extra} character${extra === 1 ? '' : 's'} before sending.`,

  attach: 'Attach files',
  attachFile: '+ File',
  attachHint: (maxFiles, maxSize) =>
    `Attach up to ${maxFiles} files · ${maxSize} MB each · text, PDF or image`,
  insertTextFile: 'Insert a text file',
  files: 'Attachments',
  fileSize: (kilobytes) => `${kilobytes} KB`,
  excerpt: 'Excerpt',
  excerptHint: 'Only an excerpt is used as context',
  notAnalyzed: 'Not analyzed',
  notAnalyzedHint: 'The file is attached, but its content is not analyzed',
  removeFile: (name) => `Remove ${name}`,
  downloadFile: (name) => `Download ${name}`,
  uploading: 'Uploading…',
  uploadFailed: 'Upload failed.',
  uploadOffline: 'Upload failed. Check your connection.',
  uploadUnavailable: 'Uploads are not available.',
  checkConnection: 'Check your connection.',
  tooManyFiles: (maxFiles) => `Attach at most ${maxFiles} files.`,
  invalidFileSize: (maxSize) =>
    `Attach a file that is not empty, of at most ${maxSize} MB.`,
  invalidFileType: 'Choose a text file, a PDF, a PNG, a JPEG or a WebP.',
  invalidTextFile: (maxLength) =>
    `Choose a text file of at most ${maxLength} characters.`,
  unreadableText: 'This text is empty or unreadable. Use UTF-8.',
  textTooLong: (maxLength) =>
    `The text would go over the limit of ${maxLength} characters.`,

  micHint: (maxSeconds) => `Dictate · ${maxSeconds} seconds at most`,
  dictating: 'Dictation in progress',
  micStarting: 'Starting the microphone…',
  listening: 'Listening…',
  transcribing: 'Transcribing…',
  cancelDictation: 'Cancel dictation',
  stopDictation: 'Stop dictation',
  insertDictation: 'Insert dictation',
  sendDictation: 'Transcribe and send',
  spaceBeforeMarks: false,
  dictated: 'Dictated draft',
  undoDictation: 'Undo dictation',
  dictationUnavailable: 'Dictation is not available.',
  dictationTooShort: 'The dictation is too short.',
  noSpeech: 'No speech detected.',
  transcriptionFailed: 'The transcription failed.',
  micUnsupported: 'This browser does not support the microphone.',
  micDenied: 'Allow the microphone in your browser.',
  micUnavailable: 'The microphone is not available.',

  mention: 'Mention an element, a media file or a member (@)',
  mentionMembers: 'Mention one or more members',
  members: 'Team',
  context: 'Context of the message',
  removeContext: 'Remove',

  defer: 'Later',
  revise: 'Reload the options',
  confirm: 'Confirm this choice',
  previousQuestion: 'Previous question',
  nextQuestion: 'Next question',
  questionPosition: (position, count) => `${position} of ${count}`,
  recommended: 'Recommended',
  example: (text) => `Example: ${text}`,
  sampleBrand: 'Your brand',
  sampleHeading: 'A clear, memorable identity',
  sampleBody: 'Every detail makes the whole consistent and easy to read.',
  fonts: (brand, heading, body) =>
    `Brand: ${brand} · Headings: ${heading} · Body: ${body}`,
  selected: (count) => `${count} selected`,
  selectedOf: (count, total, remaining) =>
    `${count} / ${total} selected · ${
      remaining > 0 ? `Choose ${remaining} more` : 'Ready to confirm'
    }`,
  revising: 'Loading new options…',
  noChoices: 'Click “Reload the options” to get suggestions, or answer below.',
};

/** The same object as long as `given` is the same. */
export const useChatComposerLabels = (
  given?: Partial<ChatComposerLabels>
): ChatComposerLabels =>
  useMemo(() => ({ ...CHAT_COMPOSER_LABELS, ...given }), [given]);
