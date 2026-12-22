import React from 'react';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { X } from 'lucide-react';
import {
  contextKey,
  type ContextGroup,
  type ContextItem,
  type ContextSource,
} from './ContextPicker.type';

const seconds = (value: number) => `${value.toFixed(1).replace('.', ',')} s`;

export const contextDetail = (item: ContextItem): string =>
  [
    item.detail,
    item.range && `${seconds(item.range.start)} à ${seconds(item.range.end)}`,
  ]
    .filter(Boolean)
    .join(' · ');

/** The picture of an item, or its letters. */
export const ContextGlyph: React.FC<{ item: ContextItem; size?: number }> = ({
  item,
  size = 30,
}) => (
  <View
    width={size}
    height={size}
    flexShrink={0}
    display="grid"
    overflow="hidden"
    style={{ placeItems: 'center' }}
    borderRadius={item.kind === 'member' ? '50%' : Math.round(size / 3.6)}
    backgroundColor="color-gray-100"
    color="theme-text"
    border="1px solid"
    borderColor="theme-border"
    fontSize={Math.max(10, Math.round(size / 2.6))}
    fontWeight={700}
    aria-hidden="true"
  >
    {item.thumbnail ? (
      <View
        as="img"
        src={item.thumbnail}
        alt=""
        width="100%"
        height="100%"
        style={{ objectFit: 'cover' }}
      />
    ) : (
      item.mono ?? item.label.trim().slice(0, 1).toUpperCase()
    )}
  </View>
);

export interface ContextChipProps {
  item: ContextItem;
  onRemove?: () => void;
  onPreview?: (item: ContextItem | null) => void;
  removeLabel?: string;
}

/** What the person is talking about, shown next to what they write. */
export const ContextChip: React.FC<ContextChipProps> = ({
  item,
  onRemove,
  onPreview,
  removeLabel = 'Retirer',
}) => {
  const detail = contextDetail(item);
  return (
    <Horizontal
      data-context-chip={contextKey(item)}
      role="listitem"
      alignItems="center"
      gap={7}
      flexShrink={0}
      minWidth={0}
      maxWidth="min(100%, 260px)"
      height={32}
      padding={onRemove ? '0 2px 0 5px' : '0 9px 0 5px'}
      borderRadius={10}
      border="1px solid"
      borderColor="theme-border"
      backgroundColor="color-gray-100"
      fontSize={13}
      onMouseEnter={() => onPreview?.(item)}
      onMouseLeave={() => onPreview?.(null)}
    >
      <ContextGlyph item={item} size={20} />
      <Text
        fontSize={13}
        fontWeight={600}
        color="theme-text"
        overflow="hidden"
        textOverflow="ellipsis"
        whiteSpace="nowrap"
        // The name is the last thing to be cut: the detail gives way first.
        minWidth={0}
        flexShrink={1}
      >
        {item.label}
      </Text>
      {detail ? (
        <Text
          fontSize={12}
          color="theme-muted"
          whiteSpace="nowrap"
          overflow="hidden"
          textOverflow="ellipsis"
          minWidth={0}
          flexShrink={1000}
        >
          {detail}
        </Text>
      ) : null}
      {onRemove ? (
        <View
          as="button"
          type="button"
          aria-label={`${removeLabel} ${item.label}`}
          title={removeLabel}
          onClick={onRemove}
          width={26}
          height={26}
          flexShrink={0}
          display="grid"
          style={{ placeItems: 'center' }}
          border="none"
          borderRadius={8}
          padding={0}
          backgroundColor="transparent"
          color="theme-muted"
          cursor="pointer"
          _hover={{ color: 'theme-text' }}
        >
          <X size={14} />
        </View>
      ) : null}
    </Horizontal>
  );
};

export interface ContextPickerLabels {
  all: string;
  list: string;
  empty: string;
  loading: string;
  failed: (sources: string) => string;
}

export const CONTEXT_PICKER_LABELS: ContextPickerLabels = {
  all: 'Tout',
  list: 'Éléments à citer',
  empty: 'Aucun résultat',
  loading: 'Recherche…',
  failed: (sources) => `Indisponible pour le moment : ${sources}`,
};

export interface ContextPickerProps {
  listId: string;
  sources: ReadonlyArray<ContextSource>;
  groups: ReadonlyArray<ContextGroup>;
  /** Position of the highlighted item among all of them. */
  activeIndex: number;
  filter?: string | null;
  onFilter?: (sourceId: string | null) => void;
  onSelect: (item: ContextItem) => void;
  onActivate?: (index: number) => void;
  onPreview?: (item: ContextItem | null) => void;
  loading?: boolean;
  failed?: ReadonlyArray<string>;
  labels?: Partial<ContextPickerLabels>;
  renderGlyph?: (item: ContextItem) => React.ReactNode;
}

/** The menu itself. The field that opens it keeps the focus and the keyboard. */
export const ContextPicker: React.FC<ContextPickerProps> = ({
  listId,
  sources,
  groups,
  activeIndex,
  filter = null,
  onFilter,
  onSelect,
  onActivate,
  onPreview,
  loading = false,
  failed = [],
  labels: given,
  renderGlyph,
}) => {
  const labels = { ...CONTEXT_PICKER_LABELS, ...given };
  const keep = (event: React.MouseEvent) => event.preventDefault();
  let index = -1;
  return (
    <Vertical
      minWidth={0}
      onMouseDown={keep}
      onMouseLeave={() => onPreview?.(null)}
    >
      {onFilter && sources.length > 1 ? (
        <Horizontal
          role="group"
          aria-label="Filtrer"
          gap={2}
          padding={6}
          position="sticky"
          top={0}
          zIndex={1}
          flexWrap="nowrap"
          overflowX="auto"
          backgroundColor="theme-surface"
          borderBottom="1px solid"
          borderColor="theme-border"
        >
          {[{ id: null, label: labels.all }, ...sources].map((source) => {
            const on = filter === source.id;
            return (
              <View
                key={source.id ?? 'all'}
                as="button"
                type="button"
                aria-pressed={on}
                tabIndex={-1}
                onClick={() => onFilter(source.id)}
                height={34}
                padding="0 11px"
                flexShrink={0}
                border="none"
                borderRadius={9}
                fontFamily="inherit"
                fontSize={13}
                fontWeight={600}
                cursor="pointer"
                whiteSpace="nowrap"
                color={on ? 'theme-text' : 'theme-muted'}
                backgroundColor={on ? 'color-gray-100' : 'transparent'}
                _hover={{ color: 'theme-text' }}
              >
                {source.label}
              </View>
            );
          })}
        </Horizontal>
      ) : null}
      <Vertical id={listId} role="listbox" aria-label={labels.list} padding={5}>
        {groups.map((group) => (
          <Vertical key={group.id} role="group" aria-label={group.label}>
            {sources.length > 1 ? (
              <Text
                fontSize={12}
                color="theme-muted"
                padding="8px 10px 4px"
                aria-hidden="true"
              >
                {group.label}
              </Text>
            ) : null}
            {group.items.map((item) => {
              index += 1;
              const own = index;
              const active = own === activeIndex;
              const detail = contextDetail(item);
              return (
                <Horizontal
                  key={contextKey(item)}
                  id={`${listId}-${own}`}
                  as="button"
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={active}
                  onClick={() => onSelect(item)}
                  onMouseMove={() => {
                    if (!active) onActivate?.(own);
                    onPreview?.(item);
                  }}
                  alignItems="center"
                  gap={10}
                  minHeight={44}
                  padding="6px 10px"
                  border="none"
                  borderRadius={10}
                  textAlign="left"
                  fontFamily="inherit"
                  cursor="pointer"
                  color="theme-text"
                  backgroundColor={active ? 'color-gray-100' : 'transparent'}
                >
                  {renderGlyph?.(item) ?? <ContextGlyph item={item} />}
                  <Vertical minWidth={0} flex={1}>
                    <Text
                      fontSize={14}
                      fontWeight={600}
                      color="theme-text"
                      overflow="hidden"
                      textOverflow="ellipsis"
                      whiteSpace="nowrap"
                    >
                      {item.label}
                    </Text>
                    {detail ? (
                      <Text
                        fontSize={12}
                        color="theme-muted"
                        overflow="hidden"
                        textOverflow="ellipsis"
                        whiteSpace="nowrap"
                      >
                        {detail}
                      </Text>
                    ) : null}
                  </Vertical>
                </Horizontal>
              );
            })}
          </Vertical>
        ))}
        {loading || !groups.length || failed.length ? (
          <Text
            role="status"
            fontSize={13}
            color="theme-muted"
            padding="8px 10px"
          >
            {loading
              ? labels.loading
              : failed.length
              ? labels.failed(failed.join(', '))
              : labels.empty}
          </Text>
        ) : null}
      </Vertical>
    </Vertical>
  );
};
