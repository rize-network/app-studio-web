import React, { useMemo, useState } from 'react';
import { Image, Pressable } from 'react-native';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { computeJustifiedMediaRows } from './JustifiedMediaGrid.layout';
import type {
  JustifiedMediaGridProps,
  JustifiedMediaItem,
  JustifiedMediaTileLayout,
} from './JustifiedMediaGrid.props';

export const JustifiedMediaGridView: React.FC<JustifiedMediaGridProps> = ({
  items,
  targetRowHeight = 200,
  minRowHeight = 120,
  maxRowHeight = 360,
  gap = 8,
  tileRadius = 8,
  lastRowBehavior = 'left',
  initialWidth = 0,
  label = 'Media gallery',
  onItemPress,
  renderItem,
  renderOverlay,
  emptyState = null,
  views,
  ...props
}) => {
  const [measuredWidth, setMeasuredWidth] = useState(initialWidth);

  const rows = useMemo(
    () =>
      computeJustifiedMediaRows(items, {
        containerWidth: measuredWidth,
        targetRowHeight,
        minRowHeight,
        maxRowHeight,
        gap,
        lastRowBehavior,
      }),
    [
      items,
      measuredWidth,
      targetRowHeight,
      minRowHeight,
      maxRowHeight,
      gap,
      lastRowBehavior,
    ]
  );

  if (!items.length) {
    return emptyState ? <>{emptyState}</> : null;
  }

  const renderTile = (
    item: JustifiedMediaItem,
    index: number,
    layout: JustifiedMediaTileLayout
  ) => {
    const tileLabel =
      item.alt || item.title || item.caption || `Open media ${index + 1}`;
    const body = (
      <View
        position="relative"
        width={layout.width}
        height={layout.height}
        borderRadius={tileRadius}
        overflow="hidden"
        backgroundColor="theme-surface"
        {...views?.tile}
      >
        {renderItem ? (
          renderItem(item, index, layout)
        ) : (
          <Image
            source={{
              uri:
                item.type === 'video' && item.poster ? item.poster : item.src,
            }}
            accessibilityLabel={item.alt ?? item.title ?? ''}
            resizeMode="cover"
            style={{ width: '100%', height: '100%' }}
          />
        )}
        {item.badge != null && (
          <View position="absolute" top={8} left={8}>
            {item.badge}
          </View>
        )}
        {item.caption && (
          <View
            position="absolute"
            left={0}
            right={0}
            bottom={0}
            paddingHorizontal={8}
            paddingVertical={6}
            backgroundColor="rgba(15, 23, 42, 0.68)"
          >
            <Text color="#ffffff" fontSize={12} numberOfLines={1}>
              {item.caption}
            </Text>
          </View>
        )}
        {renderOverlay?.(item, index)}
      </View>
    );

    if (onItemPress) {
      return (
        <Pressable
          key={item.id}
          accessibilityRole="button"
          accessibilityLabel={tileLabel}
          onPress={() => onItemPress(item, index)}
          style={{ minWidth: 44, minHeight: 44 }}
        >
          {body}
        </Pressable>
      );
    }

    return <View key={item.id}>{body}</View>;
  };

  return (
    <Vertical
      accessibilityLabel={label}
      width="100%"
      gap={gap}
      onLayout={(event: any) => {
        const nextWidth = event?.nativeEvent?.layout?.width;
        if (typeof nextWidth === 'number' && nextWidth > 0) {
          setMeasuredWidth(nextWidth);
        }
      }}
      {...props}
      {...views?.container}
    >
      {rows.map((row, rowIndex) => (
        <Horizontal
          key={`row-${rowIndex}`}
          gap={gap}
          width="100%"
          justifyContent={
            row.isLastRow && lastRowBehavior === 'center'
              ? 'center'
              : 'flex-start'
          }
          {...views?.row}
        >
          {row.tiles.map((tile) => renderTile(tile.item, tile.index, tile))}
        </Horizontal>
      ))}
    </Vertical>
  );
};
