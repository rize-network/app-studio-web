import React, { useCallback, useMemo } from 'react';
import { Horizontal, Text, View, useTheme } from 'app-studio';
import { ChatInputViewProps } from './ChatInput.props';
import {
  DefaultChatInputStyles,
  Shapes,
  Sizes,
  Variants,
} from './ChatInput.style';
import { AttachmentGroup } from '../AttachmentGroup';
import { EditableInput } from '../EditableInput';
import { Uploader } from '../../Uploader/Uploader';
import { PromptExamples } from '../PromptExamples';
import { Loader } from '../../Loader/Loader';
import {
  StopIcon,
  SendIcon,
  LoadingSpinnerIcon,
  AttachmentIcon,
} from '../../Icon/Icon';
import { AudioRecorder } from '../AudioRecorder';
import { INHERITED_FONT } from '../../../design-system/inheritFont';

const ChatInputView: React.FC<ChatInputViewProps> = React.memo(
  ({
    // Props from parent
    formMode,
    submitOnEnter,
    submitDisabled,
    submitLabel,
    inputLabel,
    maxLength,
    defaultValue,
    onSubmit,
    placeholder = 'Type your message… use @ to mention',
    loading = false,
    disabled = false,
    // Alias already collapsed into `disabled` by the ChatInput wrapper;
    // destructured here only so it never leaks onto the DOM container.
    isDisabled,
    isWorkerRunning,
    onStopWorker,
    rightElement,
    onKeyDown,
    isAgentRunning = false,
    enableAudioRecording = false,
    leftButtons,
    rightButtons,
    onStopAgent,
    loadingText = 'Agent is working...',
    autoFocus = true,
    sandboxId,
    hideAttachments = false,
    allowDrop,
    isDropEnabled: stateIsDropEnabled,
    attachmentText = '',
    promptExamples = [],
    suggestions = [],
    errorMessage,
    size = 'md',
    shape = 'rounded',
    variant = 'default',
    views = {},
    mentionData = [],
    mentionTrigger = '@',
    onMentionSelect,
    onAudioRecordingStart,
    onAudioRecordingStop,

    // Non-DOM props from ChatInputProps that must not leak to the underlying div
    showGuideTip,
    guideVideoUrl,
    onGuideClose,
    onFileBrowse,
    onUploadProgress,
    onUploadSuccess,
    onUploadError,
    onFileUpload,
    onSubmitError,
    onPromptExampleSelect,

    // Form-control mirror props (kept off the container element)
    name,
    hiddenInput = true,

    // Props from state
    value,
    handleChange,
    setValue,
    handleSubmit,
    editableRef,
    fileInputRef,
    hiddenInputRef,
    isUploading,
    uploadProgress,
    isDraggingOver,
    uploadedFiles,
    pendingFiles,
    getPendingFiles,
    clearPendingFiles,
    removeUploadedFile,
    setPendingFiles,
    setUploadedFiles,
    setIsUploading,
    startUpload,
    selectedModel,
    handleModelChange,
    modelOptions,
    subscriptionStatus,
    canAccessModel,
    isGuideTipShown,
    hideGuideTip,
    handlePromptExampleSelect,
    handleDragOver,
    handleDragLeave,
    onChange,

    // Other props
    ...props
  }) => {
    const {
      /* getColor */
    } = useTheme();

    // Combine styles (memoized to avoid recreation on every render)
    const containerStyles = useMemo(
      () => ({
        ...DefaultChatInputStyles.container,
        ...Shapes[shape],
        ...views?.container,
      }),
      [shape, views?.container]
    );

    const contentStyles = useMemo(
      () => ({
        ...DefaultChatInputStyles.content,
        ...Sizes[size],
        ...Variants[variant],
        ...views?.content,
      }),
      [size, variant, views?.content]
    );

    // Determine if the submit button should be enabled
    const hasText = (value?.trim().length ?? 0) > 0 || uploadedFiles.length > 0;

    const handleRecordingComplete = useCallback(
      (file: File) => {
        // Enqueue and upload the recorded file
        startUpload([file]);
        onAudioRecordingStop?.(file);
      },
      [startUpload, onAudioRecordingStop]
    );

    // Handle multiple file uploads for the Uploader component
    const handleMultipleFileUpload = useCallback(
      (files: File[]) => {
        // Filter files that exceed size limit (50MB)
        const filteredFiles = files.filter((file) => {
          if (file.size > 50 * 1024 * 1024) {
            console.error(`File size exceeds 50MB limit: ${file.name}`);
            return false;
          }
          return true;
        });

        if (filteredFiles.length > 0) {
          // Enqueue and start upload for the batch
          startUpload(filteredFiles);
        }
      },
      [startUpload]
    );

    const isDropEnabled =
      stateIsDropEnabled ??
      ((allowDrop ?? !hideAttachments) && !(disabled && !isAgentRunning));

    const handleDrop = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        if (!isDropEnabled) return;
        e.preventDefault();
        e.stopPropagation();
        handleDragLeave(e);

        if (e.dataTransfer.files.length > 0) {
          const files = Array.from(e.dataTransfer.files) as File[];
          handleMultipleFileUpload(files);
        }
      },
      [isDropEnabled, handleDragLeave, handleMultipleFileUpload]
    );

    // Combine mention data with uploaded files (memoized to avoid recreation on every render)
    const combinedMentionData = useMemo(
      () => [
        ...(mentionData || []),
        ...uploadedFiles.map((file, index) => ({
          id: `file-${index}`,
          name: file.name,
        })),
      ],
      [mentionData, uploadedFiles]
    );

    return (
      <View
        display="flex"
        flexDirection="column"
        // Width and maxWidth will come from containerStyles
        boxSizing="border-box"
        {...containerStyles}
        {...props}
        {...(isDropEnabled
          ? {
              onDragOver: handleDragOver,
              onDragLeave: handleDragLeave,
              onDrop: handleDrop,
            }
          : {})}
      >
        {/* Prompt Examples */}
        {promptExamples.length > 0 && (
          <PromptExamples
            examples={promptExamples}
            onSelect={handlePromptExampleSelect}
            views={{
              container: views?.promptExamples,
              item: views?.promptExampleItem,
            }}
          />
        )}
        {isAgentRunning && (
          <Horizontal
            justifyContent="center"
            alignItems="center"
            gap={8}
            padding="8px 0"
            enter={{
              from: { opacity: 0, y: -10 },
              duration: 300,
            }}
            {...views?.loadingIndicator}
          >
            <LoadingSpinnerIcon
              widthHeight={12}
              color="currentColor"
              filled={false}
              loop={{ preset: 'spin', duration: 1000 }}
            />
            <Text color="color-gray-500">{loadingText}</Text>
          </Horizontal>
        )}
        <View position="relative" width="100%" overflow="visible">
          {/* Input Area */}
          <View
            as={formMode === 'embedded' ? 'div' : 'form'}
            onSubmit={formMode === 'embedded' ? undefined : handleSubmit}
            onKeyDown={(event: React.KeyboardEvent) => {
              if (
                submitOnEnter &&
                editableRef.current?.contains(event.target as Node) &&
                !event.defaultPrevented &&
                !event.nativeEvent.isComposing &&
                event.keyCode !== 229 &&
                event.key === 'Enter' &&
                !event.shiftKey &&
                !isAgentRunning
              ) {
                handleSubmit(event);
              }
            }}
            overflow="visible"
            display="flex"
            flexDirection="column"
            position="relative"
            // transition="background-color 0.2s ease"
            // Apply base styles first, then override with conditional background color

            boxSizing="border-box"
            minWidth={0}
            {...contentStyles}
            {...containerStyles}
            paddingHorizontal={16}
            paddingVertical={10}
            backgroundColor={isDraggingOver ? 'color-blue-50' : undefined}
          >
            {/* Attachments */}
            <AttachmentGroup
              files={uploadedFiles}
              sandboxId={sandboxId}
              onRemove={removeUploadedFile}
              showPreviews={true}
              views={{
                container: views?.attachments,
                item: views?.attachmentItem,
                name: views?.attachmentName,
                size: views?.attachmentSize,
                removeButton: views?.attachmentRemove,
              }}
            />

            {/* Editable Input */}
            <EditableInput
              ref={editableRef}
              value={value || ''}
              onChange={handleChange}
              placeholder={placeholder}
              disabled={disabled && !isAgentRunning}
              autoFocus={autoFocus}
              onKeyDown={onKeyDown}
              suggestions={suggestions || []}
              showSuggestions={suggestions && suggestions.length > 0 && !value}
              onSuggestionSelect={(suggestion) => {
                handleChange(suggestion.text);
              }}
              mentionData={combinedMentionData}
              mentionTrigger={mentionTrigger}
              onMentionSelect={onMentionSelect}
              name={name}
              hiddenInput={hiddenInput}
              hiddenInputRef={hiddenInputRef}
              views={{
                container: {},
                input: {
                  'aria-label': inputLabel ?? placeholder,
                  ...views?.editableInput,
                },
                hiddenInput: { maxLength, ...views?.hiddenInput },
              }}
            />

            {/* Bottom Controls */}
            <Horizontal
              justifyContent="space-between"
              alignItems="center"
              marginTop="8px"
              gap={8}
              flexWrap="wrap"
            >
              <Horizontal
                minWidth={0}
                maxWidth="100%"
                gap={8}
                flexWrap="wrap"
                alignItems="center"
              >
                {/* File Upload Button */}
                {!hideAttachments && (
                  // `display: contents` keeps the wrapper out of layout; it
                  // only exists to observe activation of the file-browse
                  // affordance. The Uploader opens the dialog by clicking its
                  // hidden file input, so that programmatic click — the one
                  // whose target is the input itself — is the single reliable
                  // "file browser opened" signal (the user's surface click
                  // bubbles here too, but with a different target).
                  <View
                    display="contents"
                    onClickCapture={
                      onFileBrowse
                        ? (event: React.MouseEvent) => {
                            if (
                              (event.target as HTMLElement).tagName === 'INPUT'
                            ) {
                              onFileBrowse();
                            }
                          }
                        : undefined
                    }
                  >
                    <Uploader
                      accept="*/*"
                      icon={<AttachmentIcon widthHeight={16} />}
                      maxSize={50 * 1024 * 1024} // 50MB limit
                      multiple={true}
                      onMultipleFileSelect={handleMultipleFileUpload}
                      isLoading={isUploading}
                      progress={uploadProgress || 0}
                      text={attachmentText}
                      fileType="file"
                      renderError={({ errorMessage }) => null}
                      views={{
                        container: {
                          height: '36px',
                          //margin: '0 12px',
                          // borderRadius: '8px',
                          // backgroundColor: 'transparent',
                          // border: '1px solid',
                          // borderColor: 'color-gray-300',
                          cursor: 'pointer',
                          _hover: {
                            backgroundColor: 'color-gray-100',
                          },
                          ...views?.fileButton,
                        },
                      }}
                      containerProps={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                        borderRadius: shape === 'rounded' ? '50%' : 4,
                        padding: 10,
                      }}
                      textProps={{
                        fontSize: '14px',
                        color: 'color-gray-600',
                      }}
                      validateFile={(file: File) => {
                        if (file.size > 50 * 1024 * 1024) {
                          return 'File size exceeds 50MB limit';
                        }
                        return null;
                      }}
                    />
                  </View>
                )}
                {leftButtons}
              </Horizontal>

              {/* Submit Button */}
              <Horizontal
                marginLeft="auto"
                flexShrink={0}
                gap={8}
                alignItems="center"
              >
                {rightElement}
                {enableAudioRecording && (
                  <AudioRecorder
                    onRecordingStart={onAudioRecordingStart}
                    onRecordingComplete={handleRecordingComplete}
                    views={{ button: views?.recordButton }}
                  />
                )}
                <View
                  as="button"
                  fontFamily={INHERITED_FONT}
                  type="button"
                  data-chat-submit=""
                  aria-label={submitLabel ?? (isAgentRunning ? 'Stop' : 'Send')}
                  onClick={handleSubmit}
                  height="40px"
                  width="40px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  backgroundColor={
                    isAgentRunning
                      ? 'theme-error'
                      : hasText
                      ? 'theme-primary'
                      : 'color-gray-300'
                  }
                  color="color-white"
                  borderRadius={shape === 'rounded' ? '50%' : 4}
                  border="none"
                  cursor={hasText ? 'pointer' : 'not-allowed'}
                  disabled={
                    !isAgentRunning &&
                    (!hasText ||
                      loading ||
                      disabled ||
                      submitDisabled ||
                      (maxLength != null && (value?.length ?? 0) > maxLength))
                  }
                  transition="background-color 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease"
                  _hover={{
                    opacity: hasText || isAgentRunning ? 0.9 : 1,
                  }}
                  _active={{
                    opacity: hasText || isAgentRunning ? 0.95 : 1,
                  }}
                  _focusVisible={{
                    outline: 'none',
                    boxShadow: '0 0 0 2px white, 0 0 0 4px theme-primary',
                  }}
                  {...views?.submitButton}
                >
                  {isAgentRunning ? (
                    <StopIcon
                      widthHeight={16}
                      color="currentColor"
                      filled={false}
                    />
                  ) : loading ? (
                    <Loader type="quarter" size={16} color="color-white" />
                  ) : (
                    <SendIcon
                      widthHeight={16}
                      color="currentColor"
                      filled={false}
                    />
                  )}
                </View>

                {rightButtons}
              </Horizontal>
            </Horizontal>
          </View>
        </View>
        {/* Bottom Tip (Error Message) */}
        {errorMessage && (
          <Text color="theme-error" marginTop="4px" {...views?.bottomTip}>
            {errorMessage}
          </Text>
        )}
        {/* Agent Running Indicator */}
      </View>
    );
  }
);

export default ChatInputView;
