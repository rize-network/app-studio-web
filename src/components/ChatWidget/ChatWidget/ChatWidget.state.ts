import { useState, useCallback, useRef, useEffect } from 'react';
import type { ChatWidgetProps } from './ChatWidget.props';
// This file defines a custom React hook `useChatWidgetState` to encapsulate the state management and logic for the ChatWidget component, handling input values, message display, and submission, supporting both controlled and uncontrolled component patterns.
export function useChatWidgetState(props: ChatWidgetProps) {
  const {
    inputValue,
    onInputChange,
    onSubmit,
    onSubmitError,
    isLoading = false,
    messages = [],
  } = props;
  const [internalInputValue, setInternalInputValue] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const isControlled = inputValue !== undefined;
  const currentInputValue =
    inputValue !== undefined ? inputValue : internalInputValue;
  const latestValueRef = useRef(currentInputValue);
  latestValueRef.current = currentInputValue;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleInputChange = useCallback(
    (value: string) => {
      if (isControlled) {
        onInputChange?.(value);
      } else {
        setInternalInputValue(value);
      }
    },
    [isControlled, onInputChange]
  );
  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) {
        e.preventDefault();
      }
      if (isLoading || isSubmittingRef.current) {
        return;
      }
      const submittedValue = currentInputValue;
      const trimmedValue = submittedValue.trim();
      if (trimmedValue && onSubmit) {
        const clearDraft = () => {
          if (!isMountedRef.current) return;
          if (!isControlled && latestValueRef.current === submittedValue) {
            setInternalInputValue('');
          }
          if (inputRef.current) {
            inputRef.current.style.height = 'auto';
          }
        };

        const result = onSubmit(trimmedValue);
        if (
          result &&
          typeof (result as PromiseLike<unknown>).then === 'function'
        ) {
          isSubmittingRef.current = true;
          setIsSubmitting(true);
          Promise.resolve(result).then(
            () => {
              isSubmittingRef.current = false;
              if (isMountedRef.current) setIsSubmitting(false);
              clearDraft();
            },
            (error) => {
              isSubmittingRef.current = false;
              if (isMountedRef.current) setIsSubmitting(false);
              onSubmitError?.(error);
            }
          );
          return;
        }

        clearDraft();
      }
    },
    [currentInputValue, onSubmit, onSubmitError, isControlled, isLoading]
  );
  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages.length]);
  return {
    isLoading: Boolean(isLoading || isSubmitting),
    internalInputValue: currentInputValue,
    handleInputChange,
    handleSubmit,
    inputRef,
    messagesRef,
  };
}
