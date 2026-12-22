import React, { useLayoutEffect, useRef } from 'react';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { Paperclip, X } from 'lucide-react';
import type {
  ChatAttachment,
  ChatAttachmentsProps,
} from './ChatComposer.props';
import {
  useChatComposerLabels,
  type ChatComposerLabels,
} from './ChatComposer.labels';
import { COMPOSER_FOCUS_RING, sanitizeSafeHref } from './ChatComposer.utils';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export interface CircleActionButtonProps
  extends React.ComponentProps<typeof Horizontal> {
  label: string;
  primary?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}

export const CircleActionButton: React.FC<CircleActionButtonProps> = ({
  label,
  primary = false,
  disabled = false,
  children,
  ...props
}) => (
  <Horizontal
    as="button"
    fontFamily={INHERITED_FONT}
    type="button"
    title={label}
    aria-label={label}
    width={28}
    height={28}
    flexShrink={0}
    alignItems="center"
    justifyContent="center"
    padding={0}
    border={primary ? 'none' : '1px solid'}
    borderColor={primary ? undefined : 'theme-border'}
    borderRadius="50%"
    boxSizing="border-box"
    color={primary ? 'color-white' : 'theme-text'}
    backgroundColor={
      primary
        ? disabled
          ? 'color-gray-300'
          : 'theme-primary'
        : 'theme-surface'
    }
    cursor={disabled ? 'default' : 'pointer'}
    disabled={disabled}
    _hover={
      disabled
        ? undefined
        : { backgroundColor: primary ? 'color-gray-800' : 'color-gray-100' }
    }
    _focusVisible={COMPOSER_FOCUS_RING}
    media={{ xs: { width: 34, height: 34 } }}
    {...props}
  >
    {children}
  </Horizontal>
);

export interface ChatAttachmentStripProps {
  files: ChatAttachment[];
  disabled: boolean;
  resolveAttachmentUrl?: (item: ChatAttachment) => string | undefined;
  onRemove: (item: ChatAttachment) => void;
  labels?: Partial<ChatComposerLabels>;
}

export const ChatAttachmentStrip: React.FC<ChatAttachmentStripProps> = ({
  files,
  disabled,
  resolveAttachmentUrl,
  onRemove,
  labels: given,
}) => {
  const labels = useChatComposerLabels(given);
  const stripRef = useRef<HTMLDivElement>(null);
  const prevCountRef = useRef(0);

  useLayoutEffect(() => {
    const row = stripRef.current;
    if (row && files.length > prevCountRef.current) {
      row.scrollLeft = row.scrollWidth;
    }
    prevCountRef.current = files.length;
  }, [files.length]);

  if (!files.length) return null;

  return (
    <Horizontal
      ref={stripRef}
      gap={6}
      minWidth={0}
      overflowX="auto"
      paddingVertical={2}
      role="list"
      aria-label={labels.files}
    >
      {files.map((item) => {
        const href = sanitizeSafeHref(
          item.href ?? resolveAttachmentUrl?.(item)
        );
        return (
          <Horizontal
            key={item.id}
            data-upload={item.id}
            gap={6}
            alignItems="center"
            maxWidth="90%"
            minWidth={0}
            flexShrink={0}
            boxSizing="border-box"
            border="1px solid"
            borderColor="theme-border"
            backgroundColor="theme-surface"
            role="listitem"
            borderRadius={14}
            padding="4px 5px 4px 10px"
            media={{
              xs: { maxWidth: files.length > 1 ? '47%' : '95%', gap: 2 },
            }}
          >
            <View display="flex" media={{ xs: { display: 'none' } }}>
              <Paperclip size={15} />
            </View>
            <Vertical minWidth={0} fontSize={13}>
              {href ? (
                <View
                  as="a"
                  href={href}
                  download={item.name}
                  color="theme-text"
                  textDecoration="none"
                  overflow="hidden"
                  whiteSpace="nowrap"
                  textOverflow="ellipsis"
                  title={item.name}
                >
                  {item.name}
                </View>
              ) : (
                <Text
                  overflow="hidden"
                  whiteSpace="nowrap"
                  textOverflow="ellipsis"
                  title={item.name}
                >
                  {item.name}
                </Text>
              )}
              <Text
                color="theme-muted"
                fontSize={11}
                title={
                  item.readable ? labels.excerptHint : labels.notAnalyzedHint
                }
              >
                <Text media={{ xs: { display: 'none' } }}>
                  {labels.fileSize(Math.max(1, Math.ceil(item.size / 1024)))} ·{' '}
                </Text>
                {item.readable ? labels.excerpt : labels.notAnalyzed}
              </Text>
            </Vertical>
            <CircleActionButton
              label={labels.removeFile(item.name)}
              disabled={disabled}
              onClick={() => onRemove(item)}
            >
              <X size={15} />
            </CircleActionButton>
          </Horizontal>
        );
      })}
    </Horizontal>
  );
};

export const ChatAttachments: React.FC<ChatAttachmentsProps> = ({
  files,
  resolveAttachmentUrl,
  labels: given,
}) => {
  const labels = useChatComposerLabels(given);
  if (!files?.length) return null;

  return (
    <Horizontal gap={6} flexWrap="wrap" minWidth={0} marginVertical={5}>
      {files.map((item) => {
        const href = sanitizeSafeHref(
          item.href ?? resolveAttachmentUrl?.(item)
        );
        return (
          <Horizontal
            as={href ? 'a' : 'span'}
            key={item.id}
            href={href}
            download={href ? item.name : undefined}
            title={labels.downloadFile(item.name)}
            alignItems="center"
            gap={5}
            minWidth={0}
            maxWidth="100%"
            boxSizing="border-box"
            backgroundColor="color-gray-100"
            padding="6px 10px"
            borderRadius={10}
            color="theme-text"
            textDecoration="none"
            fontSize={13}
          >
            <Paperclip size={14} />
            <Text overflowWrap="anywhere" minWidth={0}>
              {item.name}
            </Text>
          </Horizontal>
        );
      })}
    </Horizontal>
  );
};
