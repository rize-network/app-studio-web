import React, { useMemo, useRef } from 'react';
import { Text, Vertical, View } from 'app-studio';
import { BlockContent } from '../../BlockEditor/BlockEditor/BlockEditor.content';
import {
  DisplayBlock,
  parseDocument,
} from '../../BlockEditor/BlockEditor/BlockEditor.model';
import { MarkdownProps } from './Markdown.props';
import { useMarkdownTyping } from './useMarkdownTyping';

export function MarkdownContent({
  value,
  label,
  onLinkPress,
  renderLink,
  allowImages = true,
  allowVideos = true,
  renderVideo,
  typing,
  isStreaming,
  onTypingComplete,
  labels,
  views = {},
  native = false,
  codeFontFamily = 'monospace',
  ...props
}: MarkdownProps & { native?: boolean; codeFontFamily?: string }) {
  const { displayedText, isTyping } = useMarkdownTyping(value, {
    typing,
    isStreaming,
    onTypingComplete,
  });
  const previous = useRef<DisplayBlock[]>([]);
  const document = useMemo(() => {
    const parsed = parseDocument(displayedText, previous.current, undefined, {
      display: true,
    });
    previous.current = parsed.blocks;
    return parsed;
  }, [displayedText]);
  const { style: propStyle, ...restProps } = props;
  return (
    <Vertical
      gap={12}
      minWidth={0}
      width="100%"
      maxWidth="100%"
      {...(native
        ? { accessibilityLabel: label }
        : {
            role: label ? 'region' : undefined,
            'aria-label': label,
            lineHeight: 1.6,
            style: {
              overflowWrap: 'anywhere',
              ...(propStyle as React.CSSProperties | undefined),
            },
          })}
      {...(native ? props : restProps)}
      {...views.container}
    >
      {document.sourceMode ? (
        <>
          <Text {...views.notice}>
            {labels?.sourceFallback ??
              'This Markdown contains unsupported syntax. Its source is shown as plain text.'}
          </Text>
          <Text
            fontFamily={codeFontFamily}
            minWidth={0}
            maxWidth="100%"
            {...(native
              ? { selectable: true }
              : {
                  style: {
                    whiteSpace: 'pre-wrap',
                    overflowWrap: 'anywhere',
                    overflowX: 'auto',
                  },
                })}
            {...views.source}
          >
            {displayedText}
          </Text>
        </>
      ) : (
        document.blocks
          .filter((block) => block.raw)
          .map((block) => (
            <View
              key={block.id}
              minWidth={0}
              maxWidth="100%"
              {...views.block}
            >
              <BlockContent
                block={block}
                native={native}
                codeFontFamily={codeFontFamily}
                isDisplay
                onLinkPress={onLinkPress}
                renderLink={renderLink}
                allowImages={allowImages}
                allowVideos={allowVideos}
                renderVideo={renderVideo}
              />
            </View>
          ))
      )}
      {isTyping && (
        <View
          as="span"
          width={2}
          height={16}
          backgroundColor="color-gray-700"
          {...(native
            ? { accessibilityElementsHidden: true }
            : { 'aria-hidden': true })}
          loop={{
            keyframes: {
              from: { opacity: 1 },
              '50%': { opacity: 0 },
              to: { opacity: 1 },
            },
            duration: 800,
            iterations: 'infinite',
          }}
        />
      )}
    </Vertical>
  );
}
