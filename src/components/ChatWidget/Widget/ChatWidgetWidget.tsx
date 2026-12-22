import React, { useEffect, useRef, useState } from 'react';
import { View, Text } from 'app-studio';
import { ChatWidget } from '../ChatWidget';
import { PanelIcon, CloseIcon } from '../../Icon/Icon';
import {
  useContextSelector,
  ContextOverlay,
  ContextElement,
} from './useContextSelector';
import type { Message } from '../ChatWidget/ChatWidget.type';

interface ChatWidgetWidgetProps {
  initialMessages?: Message[];
  /**
   * Answers the message. What it returns, or what its promise resolves to, is shown as the reply; nothing
   * is shown when it returns nothing. A rejection is shown as an error, with its message.
   */
  onSendMessage?: (
    message: string,
    contextElements: ContextElement[]
  ) => ChatWidgetReply | Promise<ChatWidgetReply>;
  bubbleSize?: 'sm' | 'md' | 'lg';
  title?: string;
  labels?: Partial<ChatWidgetWidgetLabels>;
}

export type ChatWidgetReply = void | string | Partial<Message>;

export interface ChatWidgetWidgetLabels {
  open: string;
  close: string;
  picking: string;
  failed: string;
}

const LABELS: ChatWidgetWidgetLabels = {
  open: 'Open the chat',
  close: 'Close the chat',
  picking: 'Click the elements to talk about. Press Esc when done.',
  failed: 'The message could not be answered. Try again.',
};

/**
 * ChatWidget Widget Component
 * A floating chat widget with DOM element selection capabilities.
 */
export const ChatWidgetWidget: React.FC<ChatWidgetWidgetProps> = ({
  initialMessages = [],
  onSendMessage,
  bubbleSize = 'md',
  title = 'ChatWidget Assistant',
  labels: givenLabels,
}) => {
  const labels = { ...LABELS, ...givenLabels };
  const [isOpen, setIsOpen] = useState(false);
  const [isContextPickerActive, setIsContextPickerActive] = useState(false);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [contextElements, setContextElements] = useState<ContextElement[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const count = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Hook for context selection
  const { highlightedElement } = useContextSelector({
    active: isContextPickerActive,
    // The chat stays open and the picker too: several elements are chosen in a row, a second click removes one.
    onSelect: (element) =>
      setContextElements((prev) =>
        prev.some((entry) => entry.id === element.id)
          ? prev.filter((entry) => entry.id !== element.id)
          : [...prev, element]
      ),
    onCancel: () => setIsContextPickerActive(false),
  });

  const toggleOpen = () => setIsOpen(!isOpen);

  const handleContextPickerClick = () => {
    setIsContextPickerActive((active) => !active);
  };

  const handleRemoveContextElement = (id: string) => {
    setContextElements((prev) => prev.filter((el) => el.id !== id));
  };

  const addMessage = (message: Partial<Message>) => {
    count.current += 1;
    setMessages((prev) => [
      ...prev,
      {
        id: `message-${Date.now()}-${count.current}`,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        ...message,
      },
    ]);
  };

  const handleSubmit = async (content: string) => {
    const elements = contextElements;
    addMessage({ role: 'user', content, contextElements: elements });
    setContextElements([]);
    setIsContextPickerActive(false);
    if (!onSendMessage) return;
    setIsLoading(true);
    try {
      const reply = await onSendMessage(content, elements);
      if (!mounted.current || !reply) return;
      addMessage(typeof reply === 'string' ? { content: reply } : { ...reply });
    } catch (error) {
      if (!mounted.current) return;
      addMessage({
        messageType: 'error',
        content:
          error instanceof Error && error.message
            ? error.message
            : labels.failed,
      });
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  };

  return (
    <View position="fixed" bottom={24} right={24} zIndex={9999}>
      {/* Context Picker Overlay */}
      <ContextOverlay element={highlightedElement} />

      {/* Picking mode: said once, at the top of the page */}
      {isContextPickerActive && (
        <View
          position="fixed"
          top={24}
          left="50%"
          transform="translateX(-50%)"
          backgroundColor="rgba(0,0,0,0.8)"
          color="white"
          padding="8px 16px"
          borderRadius="24px"
          zIndex={10000}
          boxShadow="0 4px 6px rgba(0,0,0,0.1)"
        >
          <Text fontWeight="600" fontSize="14px">
            {labels.picking}
          </Text>
        </View>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <View
          position="absolute"
          data-chatwidget-ignore="true"
          bottom={60}
          right={0}
          width="400px"
          height="600px"
          marginBottom="16px"
          backgroundColor="rgba(255, 255, 255, 0.8)"
          backdropFilter="blur(20px)"
          borderRadius="24px"
          border="1px solid rgba(255, 255, 255, 0.4)"
          boxShadow="0 25px 50px -12px rgba(0, 0, 0, 0.25)"
          overflow="hidden"
          animation="slideUp 0.3s ease-out"
          style={{
            animation: 'fadeIn 0.2s ease-out',
            transformOrigin: 'bottom right',
          }}
        >
          {/* Header */}
          <View
            padding="16px"
            borderBottom="1px solid rgba(0,0,0,0.05)"
            display="flex"
            justifyContent="space-between"
            alignItems="center"
          >
            <Text fontWeight="bold" color="color-gray-800">
              {title}
            </Text>
            <View
              as="button"
              fontFamily="inherit"
              type="button"
              aria-label={labels.close}
              onClick={() => setIsOpen(false)}
              cursor="pointer"
              padding="4px"
              borderRadius="50%"
              border="none"
              backgroundColor="transparent"
              _hover={{ backgroundColor: 'rgba(0,0,0,0.05)' }}
            >
              <CloseIcon widthHeight={16} color="color-gray-500" />
            </View>
          </View>

          {/* Chat Component */}
          <ChatWidget
            messages={messages}
            onSubmit={(content) => void handleSubmit(content)}
            isLoading={isLoading}
            size={bubbleSize}
            variant="minimal"
            enableContextPicker
            selectedContextElements={contextElements}
            onContextPickerClick={handleContextPickerClick}
            onRemoveContextElement={handleRemoveContextElement}
            styles={{
              container: {
                height: 'calc(100% - 60px)',
                backgroundColor: 'transparent',
              },
              inputContainer: {
                backgroundColor: 'white',
                margin: '0 16px 16px 16px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              },
            }}
          />
        </View>
      )}

      {/* Floating Toggle Button */}
      {(isOpen || !isContextPickerActive) && (
        <View
          as="button"
          fontFamily="inherit"
          type="button"
          aria-label={isOpen ? labels.close : labels.open}
          aria-expanded={isOpen}
          onClick={toggleOpen}
          width="56px"
          height="56px"
          borderRadius="50%"
          backgroundColor="theme-primary"
          border="none"
          boxShadow="0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)"
          cursor="pointer"
          display="flex"
          alignItems="center"
          justifyContent="center"
          transition="transform 0.2s ease"
          _hover={{ transform: 'scale(1.05)' }}
          _active={{ transform: 'scale(0.95)' }}
          data-chatwidget-ignore="true" // Ignore clicks on the widget itself for context picking
        >
          {isOpen ? (
            <CloseIcon widthHeight={24} color="white" />
          ) : (
            <PanelIcon widthHeight={24} color="white" />
          )}
        </View>
      )}
    </View>
  );
};
