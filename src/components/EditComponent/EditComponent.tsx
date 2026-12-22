import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'app-studio';
import {
  AnchoredLayer,
  anchorRect,
  type AnchoredSide,
  type LayerAnchor,
} from '../AnchoredLayer';
import { EditToolbar, type ToolbarItem } from './EditToolbar';

export interface EditComponentProps {
  /** What is being edited. An element of a same-origin iframe is followed too. */
  targetElement?: Element | null;
  /** For what is not an element: a range of text, several objects at once, a point of a 3D scene. */
  anchor?: LayerAnchor;
  items?: ReadonlyArray<ToolbarItem>;
  onToolAction?: (id: string) => void;
  /** What opens under the bar for a tool that is not `actionOnly`. Without it, every tool is an action. */
  renderPanel?: (id: string, close: () => void) => React.ReactNode;
  defaultToolId?: string;
  /** Escape. A click elsewhere is left to the app, which knows what is selected. */
  onClose?: () => void;
  side?: AnchoredSide;
  sideOffset?: number;
  /** The part of the screen the bar may cover, such as the canvas. By default, all of it. */
  boundary?: LayerAnchor;
  /** `overlay`: inside the element, for one that fills the screen. */
  variant?: 'floating' | 'overlay';
  maxVisible?: number;
  /** The AI is at work: the bar stays in place, its actions wait. */
  busy?: boolean;
  label?: string;
  moreLabel?: string;
  /** Follow the target at every frame, for a scene that moves. */
  followFrames?: boolean;
  children?: React.ReactNode;
}

const NO_ITEMS: ReadonlyArray<ToolbarItem> = [];

/** The light bar that floats next to what is selected. Nothing shows as long as nothing is. */
export const EditComponent: React.FC<EditComponentProps> = ({
  targetElement,
  anchor,
  items = NO_ITEMS,
  onToolAction,
  renderPanel,
  defaultToolId,
  onClose,
  side = 'top',
  sideOffset = 12,
  boundary,
  variant = 'floating',
  maxVisible,
  busy = false,
  label = 'Modifier la sélection',
  moreLabel,
  followFrames = true,
  children,
}) => {
  const [activeToolId, setActiveToolId] = useState(defaultToolId);
  const target = anchor ?? targetElement ?? null;
  useEffect(() => setActiveToolId(defaultToolId), [target, defaultToolId]);

  const placed = useMemo<LayerAnchor>(
    () =>
      variant === 'floating'
        ? target
        : {
            // The top edge of the element, read from the inside.
            getBoundingClientRect: () => {
              const rect = anchorRect(target);
              return rect && { ...rect, height: 0 };
            },
          },
    [target, variant]
  );

  if (!target || (!items.length && !children)) return null;

  const close = () => setActiveToolId(undefined);
  const active = items.find((item) => item.id === activeToolId);
  const panel =
    active && !active.actionOnly ? renderPanel?.(active.id, close) : null;

  return (
    <AnchoredLayer
      anchor={placed}
      side={variant === 'overlay' ? 'bottom' : side}
      align="center"
      flip="any"
      offset={sideOffset}
      boundary={boundary}
      closeOnOutside={false}
      followFrames={followFrames}
      onClose={panel ? close : onClose}
      zIndex={9000}
      data-edit-component=""
      data-studio-ignore=""
      aria-busy={busy}
      backgroundColor="theme-surface"
      color="theme-text"
      border="1px solid"
      borderColor="theme-border"
      borderRadius={14}
      boxShadow="0 10px 32px rgba(0, 0, 0, 0.2)"
      onClick={(event: React.MouseEvent) => event.stopPropagation()}
    >
      <EditToolbar
        items={items}
        activeToolId={panel ? activeToolId : undefined}
        disabled={busy}
        maxVisible={maxVisible}
        label={label}
        moreLabel={moreLabel}
        onSelectTool={(id) => {
          const item = items.find((entry) => entry.id === id);
          if (!renderPanel || item?.actionOnly) {
            close();
            onToolAction?.(id);
          } else {
            setActiveToolId((current) => (current === id ? undefined : id));
          }
        }}
      >
        {children}
      </EditToolbar>
      {panel ? (
        <View
          padding={12}
          borderTop="1px solid"
          borderColor="theme-border"
          minWidth={240}
        >
          {panel}
        </View>
      ) : null}
    </AnchoredLayer>
  );
};
