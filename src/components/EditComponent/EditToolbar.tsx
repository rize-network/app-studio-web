import React, { useState } from 'react';
import { Horizontal, View } from 'app-studio';
import { MoreHorizontal } from 'lucide-react';
import { Icon } from '../Icon/Icon';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export interface ToolbarItem {
  id: string;
  /** The name of a library icon, or the icon itself. */
  icon?: string | React.ReactNode;
  /** Shown next to the icon. Without it, the bar shows the icon alone. */
  label?: string;
  /** Said by screen readers and shown on hover when there is no label. */
  title?: string;
  /** The main action. */
  special?: boolean;
  /** Runs at once instead of opening a panel. */
  actionOnly?: boolean;
  disabled?: boolean;
  shortcut?: string;
}

export interface EditToolbarProps {
  items: ReadonlyArray<ToolbarItem>;
  activeToolId?: string;
  onSelectTool: (id: string) => void;
  /** The actions after these go behind a "more" button. */
  maxVisible?: number;
  disabled?: boolean;
  label?: string;
  moreLabel?: string;
  children?: React.ReactNode;
}

const nameOf = (item: ToolbarItem) => item.label ?? item.title ?? item.id;

/** One row of actions. The left and right arrows go from one to the next. */
export const EditToolbar: React.FC<EditToolbarProps> = ({
  items,
  activeToolId,
  onSelectTool,
  maxVisible = 5,
  disabled = false,
  label = 'Actions',
  moreLabel = 'More actions',
  children,
}) => {
  const [expanded, setExpanded] = useState(false);
  // A "more" button that hides one action takes its place for nothing.
  const cut = !expanded && items.length > maxVisible + 1;
  const shown = cut ? items.slice(0, maxVisible) : items;

  const button = (
    id: string,
    name: string,
    content: React.ReactNode,
    onClick: () => void,
    item?: ToolbarItem
  ) => {
    const active = item ? activeToolId === item.id : false;
    return (
      <View
        key={id}
        as="button"
        type="button"
        aria-label={name}
        aria-pressed={item && !item.actionOnly ? active : undefined}
        aria-keyshortcuts={item?.shortcut}
        title={item?.label ? item.title : name}
        disabled={disabled || item?.disabled}
        onClick={onClick}
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        gap={7}
        minWidth={40}
        height={40}
        padding={item?.label ? '0 12px' : 0}
        border="none"
        borderRadius={10}
        flexShrink={0}
        fontFamily={INHERITED_FONT}
        fontSize={14}
        fontWeight={600}
        whiteSpace="nowrap"
        cursor="pointer"
        color={item?.special ? 'theme-surface' : 'theme-text'}
        backgroundColor={
          item?.special
            ? 'theme-text'
            : active
            ? 'color-gray-100'
            : 'transparent'
        }
        _hover={
          item?.special ? undefined : { backgroundColor: 'color-gray-100' }
        }
        _disabled={{ opacity: 0.45, cursor: 'default' }}
      >
        {content}
      </View>
    );
  };

  return (
    <Horizontal
      role="toolbar"
      aria-label={label}
      alignItems="center"
      gap={2}
      padding={4}
      flexWrap={expanded ? 'wrap' : 'nowrap'}
      onKeyDown={(event: React.KeyboardEvent<HTMLElement>) => {
        const step =
          event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!step || (event.target as Element).closest('input,textarea,select'))
          return;
        const buttons = Array.from(
          event.currentTarget.querySelectorAll<HTMLButtonElement>(
            'button:not(:disabled)'
          )
        );
        const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
        if (at < 0) return;
        event.preventDefault();
        event.stopPropagation();
        buttons[(at + step + buttons.length) % buttons.length].focus();
      }}
    >
      {shown.map((item) =>
        button(
          item.id,
          nameOf(item),
          <>
            {typeof item.icon === 'string' ? (
              <Icon name={item.icon as never} color="currentColor" size={18} />
            ) : (
              item.icon
            )}
            {item.label}
          </>,
          () => onSelectTool(item.id),
          item
        )
      )}
      {cut
        ? button('more', moreLabel, <MoreHorizontal size={18} />, () =>
            setExpanded(true)
          )
        : null}
      {children}
    </Horizontal>
  );
};
