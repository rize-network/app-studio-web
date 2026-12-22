import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Horizontal, View } from 'app-studio';
import { Brush, Lasso, SquareDashed, Undo2, X } from 'lucide-react';
import type { ContextRegion } from '../ContextPicker';
import {
  drawStrokes,
  isEmptyStroke,
  maskRegion,
  renderMask,
  type MaskPoint,
  type MaskStroke,
  type MaskTool,
} from './RegionMaskSelector.utils';
import { INHERITED_FONT } from '../../design-system/inheritFont';

export interface RegionMaskLabels {
  tools: string;
  rect: string;
  brush: string;
  lasso: string;
  size: string;
  undo: string;
  clear: string;
  canvas: string;
}

const LABELS: RegionMaskLabels = {
  tools: 'Selection tools',
  rect: 'Rectangle',
  brush: 'Brush',
  lasso: 'Lasso',
  size: 'Brush size',
  undo: 'Undo the last stroke',
  clear: 'Clear all',
  canvas: 'Draw the area to change',
};

export interface RegionSelection {
  strokes: ReadonlyArray<MaskStroke>;
  region: ContextRegion;
  /** The mask at the size of the picture, made when it is asked for. */
  toMask: () => string;
}

export interface RegionMaskSelectorProps {
  /** The picture, or anything drawn at its ratio. */
  children?: React.ReactNode;
  src?: string;
  alt?: string;
  /** Size of the file, for the mask. Read from `src` when there is one. */
  naturalWidth?: number;
  naturalHeight?: number;
  strokes?: ReadonlyArray<MaskStroke>;
  onChange: (selection: RegionSelection | null) => void;
  tools?: ReadonlyArray<MaskTool>;
  tool?: MaskTool;
  onToolChange?: (tool: MaskTool) => void;
  disabled?: boolean;
  toolbar?: boolean;
  labels?: Partial<RegionMaskLabels>;
  style?: React.CSSProperties;
}

const ICONS = { rect: SquareDashed, brush: Brush, lasso: Lasso } as const;
const PREVIEW_SIDE = 900;

const ToolButton: React.FC<React.ComponentProps<typeof View>> = (props) => (
  <View
    as="button"
    fontFamily={INHERITED_FONT}
    type="button"
    width={40}
    height={40}
    display="grid"
    style={{ placeItems: 'center' }}
    padding={0}
    border="none"
    borderRadius={10}
    color="theme-text"
    backgroundColor="transparent"
    cursor="pointer"
    _hover={{ backgroundColor: 'color-gray-100' }}
    _disabled={{ opacity: 0.4, cursor: 'default' }}
    {...props}
  />
);

/** Show the part of a picture to change, by hand. The keyboard has a rectangle that moves and grows. */
export const RegionMaskSelector: React.FC<RegionMaskSelectorProps> = ({
  children,
  src,
  alt = '',
  naturalWidth,
  naturalHeight,
  strokes: given,
  onChange,
  tools = ['rect', 'brush', 'lasso'],
  tool: givenTool,
  onToolChange,
  disabled = false,
  toolbar = true,
  labels: givenLabels,
  style,
}) => {
  const labels = { ...LABELS, ...givenLabels };
  const areaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [own, setOwn] = useState<ReadonlyArray<MaskStroke>>([]);
  const [ownTool, setOwnTool] = useState<MaskTool>(tools[0]);
  const [size, setSize] = useState(0.06);
  const [natural, setNatural] = useState({ width: 1024, height: 1024 });
  const current = useRef<MaskStroke | null>(null);
  const strokes = given ?? own;
  const tool = givenTool ?? ownTool;
  const width = naturalWidth ?? natural.width;
  const height = naturalHeight ?? natural.height;

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    drawStrokes(
      context,
      current.current ? [...strokes, current.current] : strokes,
      canvas.width,
      canvas.height
    );
  }, [strokes]);
  useEffect(paint, [paint, width, height]);

  const commit = (next: ReadonlyArray<MaskStroke>) => {
    if (given === undefined) setOwn(next);
    const region = maskRegion(next, width / height);
    onChange(
      region && {
        strokes: next,
        region,
        toMask: () => renderMask(next, width, height),
      }
    );
  };

  const pointOf = (event: { clientX: number; clientY: number }): MaskPoint => {
    const box = areaRef.current!.getBoundingClientRect();
    const share = (value: number, all: number) =>
      Math.max(0, Math.min(1, all ? value / all : 0));
    return {
      x: share(event.clientX - box.left, box.width),
      y: share(event.clientY - box.top, box.height),
    };
  };

  const finish = () => {
    const stroke = current.current;
    current.current = null;
    if (!stroke || isEmptyStroke(stroke)) {
      paint();
      return;
    }
    // A rectangle says where, one at a time; the brush and the lasso add up.
    commit(stroke.tool === 'rect' ? [stroke] : [...strokes, stroke]);
  };

  const moveByKeys = (event: React.KeyboardEvent) => {
    const move = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!move || disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const region = maskRegion(strokes, width / height) ?? {
      x: 0.35,
      y: 0.35,
      width: 0.3,
      height: 0.3,
    };
    const [dx, dy] = move.map((step) => step * 0.02);
    const next = event.shiftKey
      ? {
          ...region,
          width: Math.max(0.02, Math.min(1 - region.x, region.width + dx)),
          height: Math.max(0.02, Math.min(1 - region.y, region.height + dy)),
        }
      : {
          ...region,
          x: Math.max(0, Math.min(1 - region.width, region.x + dx)),
          y: Math.max(0, Math.min(1 - region.height, region.y + dy)),
        };
    commit([
      {
        tool: 'rect',
        points: [
          { x: next.x, y: next.y },
          { x: next.x + next.width, y: next.y + next.height },
        ],
      },
    ]);
  };

  const scale = Math.min(1, PREVIEW_SIDE / Math.max(width, height));
  return (
    <div data-region-mask="" style={{ position: 'relative', ...style }}>
      <div
        ref={areaRef}
        role="application"
        aria-label={labels.canvas}
        tabIndex={disabled ? undefined : 0}
        onKeyDown={moveByKeys}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.focus({ preventScroll: true });
          event.currentTarget.setPointerCapture?.(event.pointerId);
          current.current = {
            tool,
            points: [pointOf(event)],
            ...(tool === 'brush' ? { size } : {}),
          };
          paint();
        }}
        onPointerMove={(event) => {
          const stroke = current.current;
          if (!stroke) return;
          const point = pointOf(event);
          current.current = {
            ...stroke,
            points:
              stroke.tool === 'rect'
                ? [stroke.points[0], point]
                : [...stroke.points, point],
          };
          paint();
        }}
        onPointerUp={finish}
        onPointerCancel={() => {
          current.current = null;
          paint();
        }}
        style={{
          position: 'relative',
          cursor: disabled ? 'default' : 'crosshair',
          touchAction: disabled ? 'auto' : 'none',
        }}
      >
        {children ??
          (src ? (
            <img
              src={src}
              alt={alt}
              draggable={false}
              onLoad={(event) =>
                setNatural({
                  width: event.currentTarget.naturalWidth || 1024,
                  height: event.currentTarget.naturalHeight || 1024,
                })
              }
              style={{ display: 'block', width: '100%', height: 'auto' }}
            />
          ) : null)}
        <canvas
          ref={canvasRef}
          width={Math.max(1, Math.round(width * scale))}
          height={Math.max(1, Math.round(height * scale))}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            opacity: 0.5,
            pointerEvents: 'none',
            filter: 'drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000)',
          }}
        />
      </div>
      {toolbar && !disabled ? (
        <Horizontal
          role="toolbar"
          aria-label={labels.tools}
          data-studio-ignore=""
          position="absolute"
          left="50%"
          bottom={12}
          alignItems="center"
          gap={2}
          padding={4}
          border="1px solid"
          borderColor="theme-border"
          borderRadius={14}
          backgroundColor="theme-surface"
          boxShadow="0 10px 32px rgba(0, 0, 0, 0.2)"
          style={{ transform: 'translateX(-50%)' }}
        >
          {tools.map((id) => {
            const Icon = ICONS[id];
            return (
              <ToolButton
                key={id}
                aria-label={labels[id]}
                title={labels[id]}
                aria-pressed={tool === id}
                backgroundColor={tool === id ? 'color-gray-100' : 'transparent'}
                onClick={() => {
                  setOwnTool(id);
                  onToolChange?.(id);
                }}
              >
                <Icon size={18} />
              </ToolButton>
            );
          })}
          {tool === 'brush' ? (
            <input
              type="range"
              min={1}
              max={20}
              value={Math.round(size * 100)}
              aria-label={labels.size}
              title={labels.size}
              onChange={(event) => setSize(Number(event.target.value) / 100)}
              style={{
                width: 96,
                margin: '0 8px',
                accentColor: 'currentColor',
              }}
            />
          ) : null}
          <ToolButton
            aria-label={labels.undo}
            title={labels.undo}
            disabled={!strokes.length}
            onClick={() => commit(strokes.slice(0, -1))}
          >
            <Undo2 size={18} />
          </ToolButton>
          <ToolButton
            aria-label={labels.clear}
            title={labels.clear}
            disabled={!strokes.length}
            onClick={() => commit([])}
          >
            <X size={18} />
          </ToolButton>
        </Horizontal>
      ) : null}
    </div>
  );
};
