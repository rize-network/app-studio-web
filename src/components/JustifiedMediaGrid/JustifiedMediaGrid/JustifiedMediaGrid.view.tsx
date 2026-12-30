import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Element, Horizontal, Text, Vertical, View } from 'app-studio';
import {
  computeJustifiedMediaRows,
  resolveItemAspectRatio,
} from './JustifiedMediaGrid.layout';
import type {
  JustifiedMediaGridProps,
  JustifiedMediaItem,
  JustifiedMediaTileLayout,
} from './JustifiedMediaGrid.props';

const FOCUS_RING = {
  outline: '2px solid theme-primary',
  outlineOffset: 2,
};

function renderDefaultMedia(
  item: JustifiedMediaItem,
  fill: boolean
): React.ReactNode {
  if (item.type === 'video') {
    return (
      <View
        position="relative"
        width="100%"
        height="100%"
        backgroundColor="#0f172a"
        display="flex"
        alignItems="center"
        justifyContent="center"
      >
        {item.poster ? (
          <img
            src={item.poster}
            alt={item.alt ?? item.title ?? ''}
            loading="lazy"
            decoding="async"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <video
            src={item.src}
            muted
            playsInline
            preload="metadata"
            aria-label={item.alt ?? item.title}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              pointerEvents: 'none',
            }}
          />
        )}
        <View
          aria-hidden="true"
          position="absolute"
          width={36}
          height={36}
          borderRadius={999}
          backgroundColor="rgba(15, 23, 42, 0.72)"
          display="flex"
          alignItems="center"
          justifyContent="center"
          pointerEvents="none"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path d="M5 3.5L13 8L5 12.5V3.5Z" fill="#ffffff" />
          </svg>
        </View>
      </View>
    );
  }

  return (
    <img
      src={item.src}
      alt={item.alt ?? ''}
      loading="lazy"
      decoding="async"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
        aspectRatio: fill ? undefined : String(resolveItemAspectRatio(item)),
      }}
    />
  );
}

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
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState(initialWidth);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return undefined;
    const measure = (next: number) => {
      if (Number.isFinite(next) && next > 0) {
        setMeasuredWidth((prev) => (Math.abs(prev - next) < 0.5 ? prev : next));
      }
    };
    measure(node.getBoundingClientRect().width);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (entry) measure(entry.contentRect.width);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, []);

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
    layout: JustifiedMediaTileLayout | null
  ) => {
    const ratio = layout?.aspectRatio ?? resolveItemAspectRatio(item);
    const tileLabel =
      item.alt || item.title || item.caption || `Open media ${index + 1}`;
    const sizingStyle: React.CSSProperties = layout
      ? {
          width: layout.width,
          height: layout.height,
          flexShrink: 0,
          flexGrow: 0,
        }
      : {
          flexGrow: ratio,
          flexBasis: `${Math.round(ratio * targetRowHeight)}px`,
          aspectRatio: String(ratio),
          minWidth: 0,
        };

    const inner = (
      <>
        {renderItem && layout
          ? renderItem(item, index, layout)
          : renderDefaultMedia(item, Boolean(layout))}
        {item.badge != null && (
          <View
            position="absolute"
            top={8}
            left={8}
            zIndex={2}
            pointerEvents="none"
          >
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
            pointerEvents="none"
            zIndex={2}
          >
            <Text
              color="#ffffff"
              fontSize={12}
              lineHeight={1.3}
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {item.caption}
            </Text>
          </View>
        )}
        {renderOverlay?.(item, index)}
      </>
    );

    if (onItemPress) {
      return (
        <Element
          key={item.id}
          as="button"
          type="button"
          data-media-tile={item.id}
          aria-label={tileLabel}
          onClick={() => onItemPress(item, index)}
          position="relative"
          display="block"
          minWidth={44}
          minHeight={44}
          padding={0}
          margin={0}
          borderWidth={0}
          borderRadius={tileRadius}
          overflow="hidden"
          backgroundColor="theme-surface"
          cursor="pointer"
          _focusVisible={FOCUS_RING}
          style={{ ...sizingStyle, textAlign: 'left' }}
          {...views?.tile}
        >
          {inner}
        </Element>
      );
    }

    return (
      <View
        key={item.id}
        data-media-tile={item.id}
        position="relative"
        borderRadius={tileRadius}
        overflow="hidden"
        backgroundColor="theme-surface"
        style={sizingStyle}
        {...views?.tile}
      >
        {inner}
      </View>
    );
  };

  return (
    <Vertical
      ref={containerRef}
      role="group"
      aria-label={label}
      data-justified-media-grid=""
      width="100%"
      minWidth={0}
      gap={gap}
      boxSizing="border-box"
      {...props}
      {...views?.container}
    >
      {rows.length > 0 ? (
        rows.map((row, rowIndex) => (
          <Horizontal
            key={`row-${rowIndex}`}
            data-justified-row={rowIndex}
            gap={gap}
            width="100%"
            minWidth={0}
            flexWrap="nowrap"
            justifyContent={
              row.isLastRow && lastRowBehavior === 'center'
                ? 'center'
                : 'flex-start'
            }
            {...views?.row}
          >
            {row.tiles.map((tile) => renderTile(tile.item, tile.index, tile))}
          </Horizontal>
        ))
      ) : (
        <Horizontal gap={gap} width="100%" minWidth={0} flexWrap="wrap">
          {items.map((item, index) => renderTile(item, index, null))}
        </Horizontal>
      )}
    </Vertical>
  );
};
