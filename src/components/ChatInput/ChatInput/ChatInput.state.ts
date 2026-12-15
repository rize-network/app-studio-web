import { useState, useRef, useEffect, useCallback } from 'react';
import { ChatInputProps } from './ChatInput.props';
import { ModelOption, PromptExample } from './ChatInput.type';

/**
 * Props accepted by useChatInputState (excludes props the hook provides)
 */
type UseChatInputStateProps = Omit<
  ChatInputProps,
  'getPendingFiles' | 'clearPendingFiles'
>;

/**
 * Custom hook for managing ChatInput state
 */
export const useChatInputState = (props: UseChatInputStateProps) => {
  const {
    value: controlledValue,
    onChange: controlledOnChange,
    onSubmit,
    autoFocus = true,
    loading = false,
    disabled = false,
    isAgentRunning = false,
    onStopAgent,
    sandboxId,
    onUploadProgress,
    onUploadSuccess,
    onUploadError,
    onFileUpload,
    onSubmitError,
    allowDrop,
    hideAttachments = false,
  } = props;

  // Determine if the component is controlled
  const isControlled =
    controlledValue !== undefined && controlledOnChange !== undefined;

  // State for uncontrolled input
  const [uncontrolledValue, setUncontrolledValue] = useState(
    props.defaultValue ?? ''
  );
  const value = isControlled ? controlledValue : uncontrolledValue;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const latestValueRef = useRef(value);
  latestValueRef.current = value;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // State for file uploads
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadQueue, setUploadQueue] = useState<File[]>([]);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);
  const currentUploadRef = useRef<File | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // State for model selection
  const [selectedModel, setSelectedModel] = useState('gpt-4');
  const [modelOptions] = useState<ModelOption[]>([
    { id: 'gpt-3.5-turbo', name: 'GPT-3.5' },
    { id: 'gpt-4', name: 'GPT-4' },
    { id: 'gpt-4-thinking', name: 'GPT-4 (Thinking)', isThinking: true },
    { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet' },
  ]);

  // Refs for DOM elements
  const editableRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Ref to the hidden `<textarea>` mirroring the editable area, used for imperative reads and writes
  const hiddenInputRef = useRef<HTMLTextAreaElement | null>(null);

  // State for UI features
  const [isGuideTipShown, setIsGuideTipShown] = useState(
    props.showGuideTip || false
  );

  // Focus the editable div on mount if autoFocus is true
  useEffect(() => {
    if (autoFocus && editableRef.current) {
      editableRef.current.focus();
    }
  }, [autoFocus]);

  // Clean up object URLs when component unmounts
  useEffect(() => {
    return () => {
      uploadedFiles.forEach((file) => {
        // if (file.localUrl) {
        //   URL.revokeObjectURL(file);
        // }
      });
    };
  }, [uploadedFiles]);

  // Handle input change for contenteditable
  const handleChange = (newValue: string) => {
    if (isControlled && controlledOnChange) {
      controlledOnChange(newValue);
    } else {
      setUncontrolledValue(newValue);
    }
  };

  // Imperatively replace the input's text.
  // Writing to the hidden mirror and dispatching a bubbling `input` event goes through exactly the
  // same path as an external write (the documented automation recipe), so the content-editable area,
  // the placeholder and `onChange` all stay in sync. Falls back to a direct state update when no
  // mirror exists (`hiddenInput={false}`, or React Native, where there is no DOM).
  const setValue = (newValue: string) => {
    const mirror = hiddenInputRef.current;
    if (mirror && typeof Event !== 'undefined') {
      mirror.value = newValue;
      mirror.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    handleChange(newValue);
  };

  const effectiveLoading = loading || isSubmitting;
  const isDropEnabled =
    (allowDrop ?? !hideAttachments) && !(disabled && !isAgentRunning);

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isAgentRunning && onStopAgent) {
      onStopAgent();
      return;
    }
    if (
      props.submitDisabled ||
      (props.maxLength != null && value.length > props.maxLength) ||
      (!(value as string).trim() && uploadedFiles.length === 0) ||
      effectiveLoading ||
      isSubmittingRef.current ||
      (disabled && !isAgentRunning)
    ) {
      return;
    }

    if (props.formMode === 'embedded' && !onSubmit) {
      e.currentTarget.closest('form')?.requestSubmit();
      return;
    }

    const submittedValue = value;
    const submittedFiles = uploadedFiles;
    let message = value;

    // Add file information to the message if files are uploaded
    if (submittedFiles.length > 0) {
      const fileInfo = submittedFiles
        .map((file) => `[Uploaded File: ${URL.createObjectURL(file)}]`)
        .join('\n');
      message = message ? `${message}\n\n${fileInfo}` : fileInfo;
    }

    // Determine model and thinking mode
    let baseModelName = selectedModel;
    let thinkingEnabled = false;

    if (selectedModel.endsWith('-thinking')) {
      baseModelName = selectedModel.replace(/-thinking$/, '');
      thinkingEnabled = true;
    }

    const clearSubmittedDraft = () => {
      if (!isMountedRef.current) return;
      if (
        !isControlled &&
        props.formMode !== 'embedded' &&
        latestValueRef.current === submittedValue
      ) {
        setUncontrolledValue('');
      }
      if (submittedFiles.length > 0) {
        const submittedSet = new Set(submittedFiles);
        setUploadedFiles((prev) =>
          prev.filter((file) => !submittedSet.has(file))
        );
        setPendingFiles((prev) =>
          prev.filter((file) => !submittedSet.has(file))
        );
      }
    };

    // Call the onSubmit callback; if it throws synchronously or returns a rejected
    // Promise, preserve the draft and attached files for retry.
    const submitResult = onSubmit?.(message as string, {
      model_name: baseModelName,
      enable_thinking: thinkingEnabled,
      ...(submittedFiles.length > 0 ? { files: [...submittedFiles] } : {}),
    });

    if (
      submitResult &&
      typeof (submitResult as PromiseLike<unknown>).then === 'function'
    ) {
      isSubmittingRef.current = true;
      setIsSubmitting(true);
      Promise.resolve(submitResult).then(
        () => {
          isSubmittingRef.current = false;
          if (isMountedRef.current) {
            setIsSubmitting(false);
          }
          clearSubmittedDraft();
        },
        (error) => {
          isSubmittingRef.current = false;
          if (isMountedRef.current) {
            setIsSubmitting(false);
          }
          onSubmitError?.(error);
        }
      );
      return;
    }

    clearSubmittedDraft();
  };

  // Handle removing an uploaded file
  const removeUploadedFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));

    if (!sandboxId && pendingFiles.length > index) {
      setPendingFiles((prev) => prev.filter((_, i) => i !== index));
    }
  };

  // Handle drag events
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isDropEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!isDropEnabled) {
      if (isDraggingOver) setIsDraggingOver(false);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
  };

  // Start uploading a batch of files (enqueue and process)
  const startUpload = useCallback(
    (files: File[]) => {
      if (!files || files.length === 0) return;

      // Add files to local states immediately for UI
      setPendingFiles((prevFiles) => [...prevFiles, ...files]);
      setUploadedFiles((prev) => [...prev, ...files]);

      // Enqueue and kick the processor
      setUploadQueue((prev) => [...prev, ...files]);
      setIsUploading(true);
    },
    [setPendingFiles, setUploadedFiles]
  );

  // Process upload queue sequentially
  const processUploadQueue = useCallback(() => {
    if (uploadQueue.length > 0 && !isProcessingQueue && onFileUpload) {
      setIsProcessingQueue(true);
      const nextFile = uploadQueue[0];
      currentUploadRef.current = nextFile;
      setUploadProgress(0);
      onUploadProgress?.(0);

      // Execute user-provided upload function
      try {
        onFileUpload(nextFile);
        // The upload function was handed the file without throwing — report
        // completion for this file and advance the queue so the next file can
        // be processed.
        setUploadQueue((prev) => prev.slice(1));
        setIsProcessingQueue(false);
        currentUploadRef.current = null;
        setUploadProgress(100);
        onUploadProgress?.(100);
        onUploadSuccess?.({ file: nextFile });
      } catch (err) {
        // Handle synchronous errors
        setUploadQueue((prev) => prev.slice(1));
        setIsProcessingQueue(false);
        currentUploadRef.current = null;
        setUploadProgress(0);
        setIsUploading((prev) => uploadQueue.length - 1 > 0 || false);
        onUploadError?.(err);
      }
    } else if (uploadQueue.length === 0 && isUploading) {
      // Nothing left to upload
      setIsUploading(false);
      setUploadProgress(0);
    }
  }, [
    uploadQueue,
    isProcessingQueue,
    onFileUpload,
    isUploading,
    onUploadError,
    onUploadProgress,
    onUploadSuccess,
  ]);

  // Effect: process whenever queue changes
  useEffect(() => {
    processUploadQueue();
  }, [uploadQueue, isProcessingQueue, processUploadQueue]);

  // Mock function for subscription status
  const subscriptionStatus = 'active';

  // Mock function to check if user can access a model
  const canAccessModel = (_model: string) => true;

  // Handle guide tip close
  const hideGuideTip = () => {
    setIsGuideTipShown(false);
    if (props.onGuideClose) {
      props.onGuideClose();
    }
  };

  // Handle prompt example selection
  const handlePromptExampleSelect = (example: PromptExample) => {
    if (isControlled && controlledOnChange) {
      controlledOnChange(example.text);
    } else {
      setUncontrolledValue(example.text);
    }

    if (props.onPromptExampleSelect) {
      props.onPromptExampleSelect(example);
    }

    // Focus the input after selecting an example
    if (editableRef.current) {
      editableRef.current.focus();
    }
  };

  // Provide getPendingFiles and clearPendingFiles for ChatInputViewProps
  const getPendingFiles = useCallback(() => pendingFiles, [pendingFiles]);
  const clearPendingFiles = useCallback(() => setPendingFiles([]), []);

  return {
    onSubmit,
    loading: effectiveLoading,
    getPendingFiles,
    clearPendingFiles,
    value,
    handleChange,
    setValue,
    handleSubmit,
    editableRef,
    fileInputRef,
    hiddenInputRef,
    isUploading,
    uploadProgress,
    isDraggingOver: isDropEnabled && isDraggingOver,
    isDropEnabled,
    uploadedFiles,
    pendingFiles,
    removeUploadedFile,
    setPendingFiles,
    setUploadedFiles,
    setIsUploading,
    startUpload,
    selectedModel,
    handleModelChange: setSelectedModel,
    modelOptions,
    subscriptionStatus,
    canAccessModel,
    handleDragOver,
    handleDragLeave,
    isGuideTipShown,
    hideGuideTip,
    handlePromptExampleSelect,
  };
};
