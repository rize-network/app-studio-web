import { ViewProps } from 'app-studio';
import {
  ChatInputStyles,
  ModelOption,
  PromptExample,
  Shape,
  Size,
  Variant,
} from './ChatInput.type';
import { Suggestion } from '../EditableInput';

/**
 * Imperative handle exposed on the `ChatInput` ref.
 *
 * The visible field is a `contentEditable` div, which has no `value` property. This handle — and the
 * hidden mirror `<textarea>` it exposes — is the supported way to read or write the input's text from
 * outside React (automation, replay engines, draft restoration).
 */
export interface ChatInputHandle {
  /**
   * Current text of the input.
   */
  getValue: () => string;

  /**
   * Replaces the text of the input. Fires `onChange` exactly like typing does, so a controlled
   * `ChatInput` still needs its parent to apply the new value.
   */
  setValue: (value: string) => void;

  /**
   * Clears the input. Shorthand for `setValue('')`.
   */
  clear: () => void;

  /**
   * Focuses the editable area.
   */
  focus: () => void;

  /**
   * Blurs the editable area.
   */
  blur: () => void;

  /**
   * The `contentEditable` element that renders the text (`role="textbox"`).
   */
  getElement: () => HTMLDivElement | null;

  /**
   * The hidden mirror `<textarea>`; `null` when `hiddenInput` is `false`. Its `value` always matches
   * the input's text and it accepts writes followed by a bubbling `input` event.
   */
  getInputElement: () => HTMLTextAreaElement | null;
}

/**
 * Props for the ChatInput component
 */
export interface ChatInputProps
  extends Omit<
    ViewProps,
    'onChange' | 'onSubmit' | 'loading' | 'defaultValue'
  > {
  /** Render within an existing form. Without onSubmit the parent form handles submission. */
  formMode?: 'standalone' | 'embedded';
  defaultValue?: string;
  submitOnEnter?: boolean;
  submitLabel?: string;
  submitDisabled?: boolean;
  inputLabel?: string;
  maxLength?: number;
  leftButtons?: React.ReactNode;
  rightButtons?: React.ReactNode;
  /**
   * Get the pending files
   */
  getPendingFiles?: () => File[];

  /**
   * Clear the pending files
   */
  clearPendingFiles?: () => void;
  /**
   * Callback function when the form is submitted.
   * When it returns a Promise, uncontrolled draft text and attached files are preserved
   * while pending and on rejection, and cleared only after the Promise fulfills.
   */
  onSubmit?: (
    message: string,
    options?: {
      model_name?: string;
      enable_thinking?: boolean;
      files?: File[];
    }
  ) => void | Promise<unknown>;

  /**
   * Optional error handler called when an async `onSubmit` promise rejects.
   */
  onSubmitError?: (error: unknown) => void;

  /**
   * Placeholder text for the input
   */
  placeholder?: string;

  /**
   * Whether the input is in a loading state
   */
  loading?: boolean;

  /**
   * Whether the input is disabled
   */
  disabled?: boolean;

  /**
   * Whether the input is disabled (camelCase alias for `disabled`)
   */
  isDisabled?: boolean;

  /**
   * Visible row count for the input
   */
  lines?: number;

  /**
   * Optional right-side affordance rendered inside the input
   */
  rightElement?: React.ReactNode;

  /**
   * Optional key handler for the editable area
   */
  onKeyDown?: (e: React.KeyboardEvent) => void;

  /**
   * Error state or value used by form wrappers
   */
  error?: any;

  /**
   * Whether an agent is currently running
   */
  isAgentRunning?: boolean;

  /**
   * Whether an agent is currently running (alias for `isAgentRunning`)
   */
  isWorkerRunning?: boolean;

  /**
   * Callback function to stop the agent
   */
  onStopAgent?: () => void;

  /**
   * Callback function to stop the worker (alias for `onStopAgent`)
   */
  onStopWorker?: () => void;

  /**
   * Whether to auto focus the input
   */
  autoFocus?: boolean;

  /**
   * Controlled value for the input
   */
  value?: string;

  /**
   * Callback function when the input value changes
   */
  onChange?: (value: string) => void;

  /**
   * Form field name for the value. Applied to the hidden mirror `<textarea>`, so the message is
   * submitted with a surrounding native `<form>` and is addressable via `[name="…"]`.
   */
  name?: string;

  /**
   * Whether to render the hidden `<textarea>` that mirrors the editable area's text (default `true`).
   * It makes `element.value` work for generic tooling; set to `false` only if the extra node is a problem.
   */
  hiddenInput?: boolean;

  /**
   * Callback function when the file browser is opened
   */
  onFileBrowse?: () => void;

  /**
   * ID of the sandbox
   */
  sandboxId?: string;

  /**
   * Callback when file upload progress changes
   */
  onUploadProgress?: (progress: number) => void;

  /**
   * Callback when file upload succeeds
   */
  onUploadSuccess?: (data: any) => void;

  /**
   * Callback when file upload fails
   */
  onUploadError?: (error: any) => void;

  /**
   * Function to execute file upload. Parent should provide this.
   * Should return an object with a loading property.
   */
  onFileUpload?: (file: File) => void;

  /**
   * Whether to hide the attachment button
   */
  hideAttachments?: boolean;

  /**
   * Explicitly enable or disable drag-and-drop file attachment on the composer.
   * Defaults to `!hideAttachments`.
   */
  allowDrop?: boolean;

  /**
   * Enable audio recording button
   */
  enableAudioRecording?: boolean;

  /**
   * Callback when audio recording starts
   */
  onAudioRecordingStart?: () => void;

  /**
   * Callback when audio recording stops
   */
  onAudioRecordingStop?: (audio: Blob) => void;

  /**
   * Title for the chat input
   */
  title?: string;

  /**
   * Whether to show the guide tip
   */
  showGuideTip?: boolean;

  /**
   * URL for the guide video
   */
  guideVideoUrl?: string;

  /**
   * Callback function when the guide tip is closed
   */
  onGuideClose?: () => void;

  /**
   * List of prompt examples
   */
  promptExamples?: PromptExample[];

  /**
   * List of suggestions for auto-completion
   */
  suggestions?: Suggestion[];

  /**
   * Callback function when a prompt example is selected
   */
  onPromptExampleSelect?: (example: PromptExample) => void;

  /**
   * Data for mention auto-completion
   */
  mentionData?: Array<{
    id: string;
    name: string;
    avatar?: string;
    description?: string;
  }>;

  /**
   * Trigger character for mentions (default: '@')
   */
  mentionTrigger?: string;

  /**
   * Callback function when a mention is selected
   */
  onMentionSelect?: (mention: {
    id: string;
    name: string;
    avatar?: string;
    description?: string;
  }) => void;

  /**
   * Error message to display at the bottom
   */
  errorMessage?: string;

  /**
   * Size of the input
   */
  size?: Size;

  /**
   * Shape of the input
   */
  shape?: Shape;

  /**
   * Variant of the input
   */
  variant?: Variant;

  /**
   * Style customization
   */
  views?: ChatInputStyles;
}

/**
 * Props for the ChatInput view component
 */
export interface ChatInputViewProps extends ChatInputProps {
  /**
   * Current value of the input
   */
  value?: string;

  /**
   * Callback function when the input value changes
   */
  handleChange: (value: string) => void;

  /**
   * Callback function when the form is submitted
   */
  handleSubmit: (e: React.FormEvent) => void;

  /**
   * Reference to the editable div element
   */
  editableRef: React.RefObject<HTMLDivElement | null>;

  /**
   * Reference to the file input element
   */
  fileInputRef: React.RefObject<HTMLInputElement | null>;

  /**
   * Reference to the hidden mirror `<textarea>` that exposes the value as a real form control
   */
  hiddenInputRef: React.RefObject<HTMLTextAreaElement | null>;

  /**
   * Imperatively replaces the input's text, going through the same path as a user edit
   */
  setValue: (value: string) => void;

  /**
   * Whether files are being uploaded
   */
  isUploading: boolean;

  /**
   * Current upload progress (0-100)
   */
  uploadProgress?: number;

  leftButtons?: React.ReactNode;
  rightButtons?: React.ReactNode;

  /**
   * Whether the user is dragging files over the input
   */
  isDraggingOver: boolean;

  /**
   * Whether drag-and-drop file attachment is currently active
   */
  isDropEnabled?: boolean;

  /**
   * List of uploaded files
   */
  uploadedFiles: File[];

  /**
   * Callback function to remove an uploaded file
   */
  removeUploadedFile: (index: number) => void;

  /**
   * Callback function to set pending files
   */
  setPendingFiles: React.Dispatch<React.SetStateAction<File[]>>;

  /**
   * Callback function to set uploaded files
   */
  setUploadedFiles: React.Dispatch<React.SetStateAction<File[]>>;

  /**
   * Callback function to set whether files are being uploaded
   */
  setIsUploading: React.Dispatch<React.SetStateAction<boolean>>;

  /**
   * Start uploading newly added files
   */
  startUpload: (files: File[]) => void;

  /**
   * Currently selected model
   */
  selectedModel: string;

  /**
   * Callback function when the model changes
   */
  handleModelChange: (model: string) => void;

  /**
   * List of available models
   */
  modelOptions: ModelOption[];

  /**
   * Subscription status
   */
  subscriptionStatus?: string;

  /**
   * Whether the user can access the selected model
   */
  canAccessModel: (model: string) => boolean;

  /**
   * Whether the guide tip is shown
   */
  isGuideTipShown: boolean;

  /**
   * Callback function to hide the guide tip
   */
  hideGuideTip: () => void;

  /**
   * Callback function to handle prompt example selection
   */
  handlePromptExampleSelect: (example: PromptExample) => void;

  /**
   * Callback function to handle drag over events
   */
  handleDragOver: (e: React.DragEvent<HTMLDivElement>) => void;

  /**
   * Callback function to handle drag leave events
   */
  handleDragLeave: (e: React.DragEvent<HTMLDivElement>) => void;

  /**
   * List of suggestions for auto-completion
   */
  suggestions?: Suggestion[];

  /**
   * Optional text label displayed while in loading state.
   */
  loadingText?: string;

  /**
   * Optional text label displayed on the attachment button / area.
   */
  attachmentText?: string;

  /**
   * Files staged for upload (pending) — surfaced by the state hook.
   */
  pendingFiles?: File[];

  /**
   * Optional error message used by some compositions (e.g. Formik wrapper).
   */
  error?: any;
}
