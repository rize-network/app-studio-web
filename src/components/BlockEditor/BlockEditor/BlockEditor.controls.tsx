import React from 'react';
import {
  Horizontal,
  Responsive,
  Text,
  Vertical,
  useResponsive,
} from 'app-studio';
import { Button } from '../../Button/Button';
import { EmojiPicker } from '../../EmojiPicker/EmojiPicker';
import {
  FileCodeIcon,
  ImagePlusIcon,
  OpenEyeIcon,
  RedoIcon,
  SaveIcon,
  SmileIcon,
  SparklesIcon,
  UndoIcon,
  type IconProps,
} from '../../Icon/Icon';
import { TextField } from '../../Form/TextField/TextField';
import { TextArea } from '../../Form/TextArea/TextArea';
import { Tooltip } from '../../Tooltip/Tooltip';
import { useTooltipContext } from '../../Tooltip/Tooltip/Tooltip.view';
import { readAppStudioExport } from '../../../design-system/motion';
import { BlockEditorLabels, BlockEditorProps } from './BlockEditor.props';
import { BlockEditorState } from './BlockEditor.state';
import { Inline } from './BlockEditor.model';
import { BlockEditorUpload } from './BlockEditor.upload';

export const BLOCK_EDITOR_COMPACT_TOOLBAR_BREAKPOINT = 480;
export const AUTO_TOOLBAR_BREAKPOINTS = {
  xs: 0,
  sm: BLOCK_EDITOR_COMPACT_TOOLBAR_BREAKPOINT,
  md: 768,
  lg: 1024,
  xl: 1280,
};

const toolbarIcons: Partial<
  Record<keyof BlockEditorLabels, React.FC<Omit<IconProps, 'name'>>>
> = {
  undo: UndoIcon,
  redo: RedoIcon,
  media: ImagePlusIcon,
  source: FileCodeIcon,
  visual: OpenEyeIcon,
  askSection: SparklesIcon,
  save: SaveIcon,
};

function ToolbarTooltipTrigger({
  native,
  render,
}: {
  native: boolean;
  render: (onLongPress?: () => void) => React.ReactElement;
}) {
  const { openTooltip } = useTooltipContext();
  return render(native ? openTooltip : undefined);
}

function ToolbarTooltip({
  label,
  native,
  children,
}: {
  label: string;
  native: boolean;
  children: (onLongPress?: () => void) => React.ReactElement;
}) {
  return (
    <Tooltip content={label} position="bottom" size="sm">
      <ToolbarTooltipTrigger native={native} render={children} />
    </Tooltip>
  );
}

export function BlockEditorControls({
  state: s,
  props,
  preserve,
  formatting = false,
  selectionActions = false,
  native = false,
  resolvedIconsOnly,
}: {
  state: BlockEditorState;
  props: BlockEditorProps;
  preserve?: React.PointerEventHandler;
  formatting?: boolean;
  selectionActions?: boolean;
  native?: boolean;
  resolvedIconsOnly?: boolean;
}) {
  const { start, end } = s.selection;
  const selected = start !== end;
  const iconsOnly =
    !formatting && (resolvedIconsOnly ?? props.toolbarIconsOnly === true);
  const controlSize = iconsOnly ? 44 : preserve ? 36 : 44;
  const button = (
    key: keyof typeof s.labels,
    action: () => void,
    disabled = false,
    content?: string
  ) => {
    const labelKey = key === 'source' && s.source ? 'visual' : key;
    const label = s.labels[labelKey];
    const ToolbarIcon = iconsOnly ? toolbarIcons[labelKey] : undefined;
    const renderButton = (onLongPress?: () => void) => (
      <Button
        key={key}
        type="button"
        size="sm"
        variant="outline"
        minWidth={controlSize}
        minHeight={controlSize}
        paddingHorizontal={ToolbarIcon ? 0 : 10}
        views={{
          content: {
            fontSize: 14,
            fontWeight: key === 'bold' ? '700' : '600',
            fontStyle: key === 'italic' ? 'italic' : 'normal',
            textDecoration:
              key === 'underline'
                ? 'underline'
                : key === 'strikethrough'
                ? 'line-through'
                : undefined,
          },
        }}
        ariaLabel={label}
        title={ToolbarIcon ? undefined : label}
        isIcon={!!ToolbarIcon}
        icon={
          ToolbarIcon && (
            <ToolbarIcon widthHeight={18} strokeWidth={2} aria-hidden />
          )
        }
        isDisabled={s.locked || disabled}
        onPointerDown={preserve}
        onMouseDown={preserve ? (event) => event.preventDefault() : undefined}
        {...(onLongPress && { onLongPress })}
        onClick={action}
      >
        {ToolbarIcon ? null : content || label}
      </Button>
    );
    return ToolbarIcon ? (
      <ToolbarTooltip key={key} label={label} native={native}>
        {renderButton}
      </ToolbarTooltip>
    ) : (
      renderButton()
    );
  };
  const renderEmoji = (onLongPress?: () => void) => (
    <EmojiPicker
      trigger={<SmileIcon widthHeight={18} strokeWidth={2} aria-hidden />}
      aria-label={s.labels.emoji}
      isDisabled={s.locked}
      onPointerDown={preserve}
      onMouseDown={preserve ? (event) => event.preventDefault() : undefined}
      onOpen={() => {
        s.holdSelection.current = true;
      }}
      onClose={() => {
        s.holdSelection.current = false;
      }}
      showRecentEmojis={false}
      onChange={(emoji) => s.replace(emoji)}
      views={{
        container: { width: 'auto' },
        trigger: {
          width: controlSize,
          height: controlSize,
          minHeight: controlSize,
          boxSizing: 'border-box',
          padding: 0,
          justifyContent: 'center',
          alignItems: 'center',
          ...(onLongPress && { onLongPress }),
        },
      }}
    />
  );
  const extraActions =
    selectionActions &&
    selected &&
    !s.locked &&
    props.renderSelectionActions?.({
      start,
      end,
      markdown: s.value.slice(start, end),
    });
  return (
    <Horizontal
      role="toolbar"
      aria-label={s.labels.selectionToolbar}
      data-toolbar-icons-only={iconsOnly ? 'true' : 'false'}
      gap={4}
      flexWrap="wrap"
      alignItems="center"
      {...props.views?.toolbar}
    >
      {formatting ? (
        <>
          {(
            [
              ['bold', 'B'],
              ['italic', 'I'],
              ['underline', 'U'],
              ['strikethrough', 'S'],
              ['code', '</>'],
            ] as Array<[Inline['kind'], string]>
          ).map(([kind, text]) =>
            button(
              kind as keyof typeof s.labels,
              () => s.format(kind),
              !selected,
              text
            )
          )}
          {button('link', s.openLink)}
          {props.generate &&
            button('askSelection', () => s.openAi('selection'), !selected)}
        </>
      ) : (
        <>
          {button('undo', () => s.undo(), !s.canUndo)}
          {button('redo', () => s.undo(true), !s.canRedo)}
          {button('media', s.openMedia)}
          {button('source', s.toggleSource, s.document.sourceMode)}
          {props.generate && button('askSection', () => s.openAi('section'))}
          {props.onSave && button('save', () => props.onSave?.())}
        </>
      )}
      {iconsOnly ? (
        <ToolbarTooltip label={s.labels.emoji} native={native}>
          {renderEmoji}
        </ToolbarTooltip>
      ) : (
        renderEmoji()
      )}
      {extraActions && (
        <Horizontal
          gap={4}
          flexWrap="wrap"
          onPointerDown={preserve}
          onMouseDown={preserve ? (event) => event.preventDefault() : undefined}
        >
          {extraActions}
        </Horizontal>
      )}
    </Horizontal>
  );
}

function AutoResponsiveBlockEditorControlsInner(controlProps: {
  state: BlockEditorState;
  props: BlockEditorProps;
  preserve?: React.PointerEventHandler;
  native?: boolean;
}) {
  const useResponsiveHook = readAppStudioExport(() => useResponsive);
  const responsive =
    typeof useResponsiveHook === 'function' ? useResponsiveHook() : undefined;
  const width = responsive?.currentWidth;
  const isCompact =
    responsive?.screen === 'xs' ||
    (typeof width === 'number' &&
      width > 0 &&
      width < BLOCK_EDITOR_COMPACT_TOOLBAR_BREAKPOINT);
  return (
    <BlockEditorControls {...controlProps} resolvedIconsOnly={isCompact} />
  );
}

export function AutoResponsiveBlockEditorControls(controlProps: {
  state: BlockEditorState;
  props: BlockEditorProps;
  preserve?: React.PointerEventHandler;
  native?: boolean;
}) {
  const ResponsiveBoundary = readAppStudioExport(() => Responsive);
  if (!ResponsiveBoundary) {
    return <BlockEditorControls {...controlProps} resolvedIconsOnly={false} />;
  }
  return (
    <ResponsiveBoundary
      container
      breakpoints={AUTO_TOOLBAR_BREAKPOINTS}
      style={{ width: '100%' }}
    >
      <AutoResponsiveBlockEditorControlsInner {...controlProps} />
    </ResponsiveBoundary>
  );
}

function AutoResponsiveToolbarSlotInner({
  children,
}: {
  children: (iconsOnly: boolean) => React.ReactNode;
}) {
  const useResponsiveHook = readAppStudioExport(() => useResponsive);
  const responsive =
    typeof useResponsiveHook === 'function' ? useResponsiveHook() : undefined;
  const width = responsive?.currentWidth;
  const isCompact =
    responsive?.screen === 'xs' ||
    (typeof width === 'number' &&
      width > 0 &&
      width < BLOCK_EDITOR_COMPACT_TOOLBAR_BREAKPOINT);
  return <>{children(isCompact)}</>;
}

export function AutoResponsiveToolbarSlot({
  enabled,
  style,
  children,
}: {
  enabled: boolean;
  style?: React.CSSProperties;
  children: (iconsOnly: boolean | undefined) => React.ReactNode;
}) {
  const ResponsiveBoundary = readAppStudioExport(() => Responsive);
  if (!enabled || !ResponsiveBoundary) {
    return <>{children(undefined)}</>;
  }
  return (
    <ResponsiveBoundary
      container
      breakpoints={AUTO_TOOLBAR_BREAKPOINTS}
      style={{ width: '100%', ...style }}
    >
      <AutoResponsiveToolbarSlotInner>
        {(isCompact) => children(isCompact)}
      </AutoResponsiveToolbarSlotInner>
    </ResponsiveBoundary>
  );
}

export function BlockEditorPanels({
  state: s,
  views,
  floating = false,
  uploadEnabled = false,
}: {
  state: BlockEditorState;
  views?: BlockEditorProps['views'];
  floating?: boolean;
  uploadEnabled?: boolean;
}) {
  if (!s.ai && !s.linkOpen && !s.media) return null;
  return (
    <Vertical
      padding={16}
      gap={12}
      borderWidth={floating ? 0 : 1}
      borderColor="color-gray-200"
      borderRadius={12}
      {...views?.panel}
    >
      {s.media && (
        <Vertical
          as={floating ? 'form' : undefined}
          role="group"
          aria-label={s.labels.media}
          gap={8}
          minWidth={floating ? 280 : undefined}
          onSubmit={
            floating
              ? (event: React.FormEvent) => {
                  event.preventDefault();
                  if (!['loading', 'picking', 'stale'].includes(s.media!.phase))
                    s.insertMedia();
                }
              : undefined
          }
        >
          <Text>{s.labels.mediaSource}</Text>
          <Horizontal gap={8}>
            {(['image', 'video'] as const).map((type) => (
              <Button
                key={type}
                type="button"
                variant={s.media!.type === type ? 'solid' : 'outline'}
                aria-pressed={s.media!.type === type}
                isDisabled={
                  s.locked ||
                  ['loading', 'picking', 'stale'].includes(s.media!.phase)
                }
                onClick={() => s.changeMedia({ type })}
              >
                {s.labels[type]}
              </Button>
            ))}
          </Horizontal>
          <TextField
            label={s.labels.mediaUrl}
            value={s.media.url}
            isAutoFocus
            isDisabled={
              s.locked ||
              ['loading', 'picking', 'stale'].includes(s.media.phase)
            }
            onChange={(url) => s.changeMedia({ url })}
          />
          <TextField
            label={s.labels.mediaDescription}
            value={s.media.description}
            isDisabled={
              s.locked ||
              ['loading', 'picking', 'stale'].includes(s.media.phase)
            }
            onChange={(description) => s.changeMedia({ description })}
          />
          {s.media.error && <Text role="alert">{s.media.error}</Text>}
          {s.media.phase === 'stale' && (
            <Text role="status">{s.labels.mediaStale}</Text>
          )}
          {['loading', 'picking'].includes(s.media.phase) ? (
            <>
              <Text role="status">
                {s.media.phase === 'picking'
                  ? s.labels.pickingMedia
                  : s.labels.uploading}
              </Text>
              <Button type="button" onClick={s.cancelMediaUpload}>
                {s.labels.cancelUpload}
              </Button>
            </>
          ) : (
            <Horizontal gap={8} flexWrap="wrap">
              <Button
                type={floating ? 'submit' : 'button'}
                isDisabled={
                  s.locked || s.media.phase === 'stale' || !s.media.url.trim()
                }
                onClick={floating ? undefined : () => s.insertMedia()}
              >
                {s.labels.apply}
              </Button>
              {uploadEnabled && (
                <BlockEditorUpload
                  state={s}
                  disabled={s.locked || s.media.phase === 'stale'}
                />
              )}
              {s.media.phase === 'error' && s.media.file && uploadEnabled && (
                <Button
                  type="button"
                  isDisabled={s.locked}
                  onClick={() => void s.uploadFile(s.media!.file!)}
                >
                  {s.labels.retry}
                </Button>
              )}
            </Horizontal>
          )}
          <Button type="button" variant="ghost" onClick={() => s.closeMedia()}>
            {s.labels.cancel}
          </Button>
        </Vertical>
      )}
      {s.linkOpen && (
        <Vertical
          as={floating ? 'form' : undefined}
          role="group"
          aria-label={s.labels.link}
          gap={8}
          minWidth={floating ? 260 : undefined}
          onSubmit={
            floating
              ? (event: React.FormEvent) => {
                  event.preventDefault();
                  s.format('link', s.link.trim());
                }
              : undefined
          }
        >
          <TextField
            label={s.labels.linkUrl}
            value={s.link}
            isAutoFocus
            onChange={s.setLink}
          />
          {s.message && <Text role="alert">{s.message}</Text>}
          <Horizontal gap={8}>
            <Button
              type={floating ? 'submit' : 'button'}
              isDisabled={s.locked}
              onClick={
                floating ? undefined : () => s.format('link', s.link.trim())
              }
            >
              {s.labels.apply}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                s.closeLink();
              }}
            >
              {s.labels.cancel}
            </Button>
          </Horizontal>
        </Vertical>
      )}
      {s.ai && (
        <Vertical role="region" aria-label={s.labels.aiPanel} gap={8}>
          <Text>
            {s.ai.scope === 'section'
              ? s.labels.askSection
              : s.labels.askSelection}
          </Text>
          <Text>{s.ai.fragment}</Text>
          <TextArea
            label={s.labels.instruction}
            value={s.ai.prompt}
            isAutoFocus
            isDisabled={s.locked || s.ai.state === 'loading'}
            onChange={(prompt) =>
              s.setAi((previous) => previous && { ...previous, prompt })
            }
          />
          {s.ai.state === 'loading' && (
            <Text role="status">{s.labels.generating}</Text>
          )}
          {s.ai.state === 'error' && (
            <Text role="alert">{s.labels.aiError}</Text>
          )}
          {s.ai.state === 'proposal' && (
            <Vertical gap={8}>
              <Text fontWeight="700">{s.labels.proposal}</Text>
              <Text>{s.ai.result}</Text>
            </Vertical>
          )}
          {s.stale && <Text role="status">{s.labels.stale}</Text>}
          <Horizontal gap={8} flexWrap="wrap">
            {s.ai.state === 'proposal' && (
              <Button
                type="button"
                isDisabled={s.locked || s.stale}
                onClick={s.applyAi}
              >
                {s.labels.apply}
              </Button>
            )}
            <Button
              type="button"
              isDisabled={
                s.locked ||
                s.stale ||
                s.ai.state === 'loading' ||
                !s.ai.prompt.trim()
              }
              onClick={() => void s.runAi()}
            >
              {s.ai.state === 'proposal' || s.ai.state === 'error'
                ? s.labels.retry
                : s.labels.generate}
            </Button>
            <Button type="button" variant="ghost" onClick={() => s.closeAi()}>
              {s.labels.discard}
            </Button>
          </Horizontal>
        </Vertical>
      )}
    </Vertical>
  );
}
