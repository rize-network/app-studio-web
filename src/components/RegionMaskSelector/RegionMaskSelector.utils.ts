import type { ContextRegion } from '../ContextPicker';

export type MaskTool = 'rect' | 'brush' | 'lasso';

/** In fractions of the picture, so a mask drawn on a small preview fits the full-size file. */
export interface MaskPoint {
  x: number;
  y: number;
}

export interface MaskStroke {
  tool: MaskTool;
  points: ReadonlyArray<MaskPoint>;
  /** Width of the brush, as a fraction of the picture's width. */
  size?: number;
}

const unit = (value: number) => Math.max(0, Math.min(1, value));

/** The smallest rectangle around what was drawn. */
export function maskRegion(
  strokes: ReadonlyArray<MaskStroke>,
  ratio = 1
): ContextRegion | null {
  let left = 1;
  let top = 1;
  let right = 0;
  let bottom = 0;
  for (const { points, tool, size = 0 } of strokes) {
    const radius = tool === 'brush' ? size / 2 : 0;
    for (const { x, y } of points) {
      left = Math.min(left, x - radius);
      right = Math.max(right, x + radius);
      top = Math.min(top, y - radius * ratio);
      bottom = Math.max(bottom, y + radius * ratio);
    }
  }
  if (right <= left || bottom <= top) return null;
  const x = unit(left);
  const y = unit(top);
  return { x, y, width: unit(right) - x, height: unit(bottom) - y };
}

/** A click, or a shape too thin to hold anything. */
export function isEmptyStroke({ tool, points }: MaskStroke): boolean {
  if (tool === 'brush') return points.length === 0;
  const region = maskRegion([{ tool, points }]);
  return !region || region.width < 0.005 || region.height < 0.005;
}

export function drawStrokes(
  context: CanvasRenderingContext2D,
  strokes: ReadonlyArray<MaskStroke>,
  width: number,
  height: number
): void {
  context.fillStyle = '#fff';
  context.strokeStyle = '#fff';
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const { tool, points, size = 0.05 } of strokes) {
    if (!points.length) continue;
    const at = points.map(({ x, y }) => [x * width, y * height] as const);
    context.beginPath();
    if (tool === 'rect') {
      const [a, b] = [at[0], at[at.length - 1]];
      context.rect(
        Math.min(a[0], b[0]),
        Math.min(a[1], b[1]),
        Math.abs(a[0] - b[0]),
        Math.abs(a[1] - b[1])
      );
      context.fill();
    } else if (tool === 'lasso') {
      at.forEach(([x, y], index) =>
        index ? context.lineTo(x, y) : context.moveTo(x, y)
      );
      context.closePath();
      context.fill();
    } else if (at.length === 1) {
      context.arc(at[0][0], at[0][1], (size * width) / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.lineWidth = size * width;
      at.forEach(([x, y], index) =>
        index ? context.lineTo(x, y) : context.moveTo(x, y)
      );
      context.stroke();
    }
  }
}

/** A PNG of the size of the picture: white where the AI may change it, black elsewhere. */
export function renderMask(
  strokes: ReadonlyArray<MaskStroke>,
  width: number,
  height: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const context = canvas.getContext('2d');
  if (!context)
    throw new Error('Ce navigateur ne sait pas dessiner le masque.');
  context.fillStyle = '#000';
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawStrokes(context, strokes, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}
