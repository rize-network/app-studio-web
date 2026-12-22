import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { View } from 'app-studio';
import {
  anchorElement,
  anchorRect,
  computeAnchoredPosition,
  visiblePart,
  type AnchoredAlign,
  type AnchoredFlip,
  type AnchoredPosition,
  type AnchoredSide,
  type LayerAnchor,
} from './AnchoredLayer.utils';

export interface AnchoredLayerProps
  extends Omit<React.ComponentProps<typeof View>, 'children' | 'maxHeight'> {
  anchor: LayerAnchor;
  open?: boolean;
  side?: AnchoredSide;
  align?: AnchoredAlign;
  /** `any`: next to something tall rather than over it. */
  flip?: AnchoredFlip;
  /** Distance to the anchor. */
  offset?: number;
  /** Distance kept with the edges of the screen, or of the boundary. */
  margin?: number;
  /** The part of the screen the layer may cover. By default, all of it. */
  boundary?: LayerAnchor;
  /** Follow the anchor at every frame: for what moves without scrolling, such as a 3D object. */
  followFrames?: boolean;
  /** Escape, or a press outside the layer and its anchor. */
  onClose?: (reason: 'escape' | 'outside') => void;
  closeOnOutside?: boolean;
  zIndex?: number;
  /** In pixels. The room left on screen can make it lower. */
  maxHeight?: number;
  children: React.ReactNode;
}

const useIsomorphicLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** The open layers that Escape can close, the last one opened at the end: Escape closes that one only. */
const escapable: symbol[] = [];

const near = (a: number, b: number) => Math.abs(a - b) < 0.5;

/**
 * A floating surface attached to something on screen. It lives at the end of the page, so no
 * scrolling or clipping ancestor can cut it; it flips, stays inside the screen and follows its anchor.
 */
export const AnchoredLayer: React.FC<AnchoredLayerProps> = ({
  anchor,
  open = true,
  side = 'bottom',
  align = 'start',
  flip,
  offset = 8,
  margin = 8,
  boundary,
  followFrames = false,
  onClose,
  closeOnOutside = true,
  zIndex = 10000,
  maxHeight = Infinity,
  children,
  style,
  ...props
}) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<AnchoredPosition | null>(null);
  const element = anchorElement(anchor);
  const latest = useRef({ anchor, boundary, onClose });
  latest.current = { anchor, boundary, onClose };

  useIsomorphicLayoutEffect(() => {
    if (!open || typeof window === 'undefined') {
      setPosition(null);
      return;
    }
    const visual = window.visualViewport;
    const measure = () => {
      const layer = layerRef.current;
      const target = anchorRect(latest.current.anchor);
      if (!layer || !target) {
        setPosition(null);
        return;
      }
      const screen = {
        top: visual?.offsetTop ?? 0,
        left: visual?.offsetLeft ?? 0,
        width: visual?.width ?? window.innerWidth,
        height: visual?.height ?? window.innerHeight,
      };
      const limits = anchorRect(latest.current.boundary);
      const inside = limits && visiblePart(limits, screen);
      const next = computeAnchoredPosition({
        anchor: target,
        // scrollHeight: the height it would like, not the one a previous maxHeight left it
        layer: {
          width: layer.offsetWidth,
          height: Math.min(
            maxHeight,
            Math.max(layer.offsetHeight, layer.scrollHeight)
          ),
        },
        viewport:
          inside && inside.width > 0 && inside.height > 0 ? inside : screen,
        side,
        align,
        flip,
        offset,
        margin,
      });
      setPosition((prev) =>
        prev &&
        prev.side === next.side &&
        near(prev.top, next.top) &&
        near(prev.left, next.left) &&
        near(prev.maxHeight, next.maxHeight)
          ? prev
          : next
      );
    };
    measure();

    if (followFrames) {
      let frame = 0;
      const tick = () => {
        measure();
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(frame);
    }

    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(measure);
    if (layerRef.current) observer?.observe(layerRef.current);
    if (element) observer?.observe(element);
    const windows = new Set<Window>([window]);
    if (element?.ownerDocument.defaultView) {
      windows.add(element.ownerDocument.defaultView);
    }
    windows.forEach((view) => {
      view.addEventListener('scroll', measure, true);
      view.addEventListener('resize', measure);
    });
    visual?.addEventListener('scroll', measure);
    visual?.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      windows.forEach((view) => {
        view.removeEventListener('scroll', measure, true);
        view.removeEventListener('resize', measure);
      });
      visual?.removeEventListener('scroll', measure);
      visual?.removeEventListener('resize', measure);
    };
  }, [
    open,
    element,
    anchor,
    side,
    align,
    flip,
    offset,
    margin,
    followFrames,
    maxHeight,
  ]);

  const closable = Boolean(onClose);
  useEffect(() => {
    if (!open || !closable || typeof document === 'undefined') return;
    const token = Symbol('layer');
    escapable.push(token);
    const onKey = (event: KeyboardEvent) => {
      if (
        event.key !== 'Escape' ||
        escapable[escapable.length - 1] !== token ||
        !latest.current.onClose
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      latest.current.onClose('escape');
    };
    const onPress = (event: Event) => {
      const target = event.target as Node | null;
      if (
        !target ||
        layerRef.current?.contains(target) ||
        anchorElement(latest.current.anchor)?.contains(target)
      ) {
        return;
      }
      latest.current.onClose?.('outside');
    };
    document.addEventListener('keydown', onKey, true);
    if (closeOnOutside) document.addEventListener('pointerdown', onPress, true);
    return () => {
      escapable.splice(escapable.indexOf(token), 1);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onPress, true);
    };
  }, [open, closable, closeOnOutside]);

  if (!open || typeof document === 'undefined') return null;

  // The layer leaves its place in the page: it takes its theme with it. An app that sets its own
  // variables on a container marks it with `data-layer-root`, and its layers stay inside.
  const container =
    element?.closest('dialog[open], [data-layer-root]') ??
    document.querySelector('[data-layer-root]') ??
    document.body;
  const around = element?.closest('[data-theme]');
  // Said twice, a theme would put its own colours back over those of the app.
  const themed = around?.contains(container) ? null : around;

  return createPortal(
    <div
      data-anchored-layer=""
      data-theme={themed?.getAttribute('data-theme') ?? undefined}
      data-theme-scope={themed?.getAttribute('data-theme-scope') ?? undefined}
      style={{ display: 'contents' }}
    >
      <View
        ref={layerRef}
        data-side={position?.side}
        {...props}
        position="fixed"
        zIndex={zIndex}
        maxWidth="calc(100vw - 16px)"
        boxSizing="border-box"
        overflowY="auto"
        overscrollBehavior="contain"
        style={{
          ...style,
          top: position?.top ?? 0,
          left: position?.left ?? 0,
          maxHeight: Math.min(
            maxHeight,
            Math.floor(position?.maxHeight ?? 100000)
          ),
          visibility: position ? 'visible' : 'hidden',
        }}
      >
        {children}
      </View>
    </div>,
    container
  );
};

AnchoredLayer.displayName = 'AnchoredLayer';
