import React, { useState, useCallback, useEffect, useRef } from 'react';

export interface ContextElement {
  id: string;
  name: string;
  tagName: string;
  rect: DOMRect;
}

/** The same element always gets the same id: its own, or its place in the page. */
export function elementId(element: Element): string {
  const own = element.getAttribute('data-studio-entity') || element.id;
  if (own) return own;
  const path: string[] = [];
  for (
    let node: Element | null = element;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (node !== element && node.id) {
      path.unshift(`#${node.id}`);
      break;
    }
    const same = node.parentElement
      ? Array.from(node.parentElement.children).indexOf(node) + 1
      : 1;
    path.unshift(`${node.tagName.toLowerCase()}:nth-child(${same})`);
  }
  return path.join('>');
}

interface UseContextSelectorProps {
  onSelect: (element: ContextElement) => void;
  onCancel: () => void;
  active: boolean;
}

export function useContextSelector({
  onSelect,
  onCancel,
  active,
}: UseContextSelectorProps) {
  const [highlightedElement, setHighlightedElement] =
    useState<ContextElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Where the pointer was last: the outline is measured again when the page scrolls under it.
  const pointer = useRef<{ clientX: number; clientY: number } | null>(null);

  // Handle mouse move to consistently highlight elements
  const handleMouseMove = useCallback(
    (e: { clientX: number; clientY: number }) => {
      if (!active) return;
      pointer.current = { clientX: e.clientX, clientY: e.clientY };

      const target = document.elementFromPoint(
        e.clientX,
        e.clientY
      ) as HTMLElement;

      // Ignore if targeting the overlay itself or the widget
      if (
        !target ||
        target === document.body ||
        target.closest('[data-chatwidget-ignore="true"]') ||
        target.closest('#chatwidget-overlay')
      ) {
        setHighlightedElement(null);
        return;
      }

      const rect = target.getBoundingClientRect();

      // Compute a helpful name
      let name =
        target.getAttribute('data-studio-label') ??
        target.tagName.toLowerCase();
      if (target.hasAttribute('data-studio-label')) {
        // The app named it: nothing to add.
      } else if (target.id) name += `#${target.id}`;
      else if (target.className && typeof target.className === 'string') {
        // Just take the first class for brevity
        const firstClass = target.className.split(' ')[0];
        if (firstClass) name += `.${firstClass}`;
      }

      // Get some text content if available for better context
      const text = target.innerText?.trim().slice(0, 20);
      if (text && !target.hasAttribute('data-studio-label'))
        name += ` ("${text}...")`;

      setHighlightedElement({
        id: elementId(target),
        name,
        tagName: target.tagName.toLowerCase(),
        rect,
      });
    },
    [active]
  );

  // Handle click to select
  const handleClick = useCallback(
    (e: MouseEvent) => {
      if (!active) return;

      // If clicking inside the widget, don't trigger selection
      const target = e.target as HTMLElement;
      if (target.closest('[data-chatwidget-ignore="true"]')) {
        return;
      }

      e.preventDefault();
      e.stopPropagation();

      if (highlightedElement) {
        onSelect(highlightedElement);
      }
    },
    [active, highlightedElement, onSelect]
  );

  // Handle escape to cancel
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!active) return;

      if (e.key === 'Escape') {
        onCancel();
      }
    },
    [active, onCancel]
  );

  useEffect(() => {
    // `document` is web-only; the inspector overlay is a no-op on React Native.
    if (typeof document === 'undefined') return;
    const handleScroll = () => {
      if (pointer.current) handleMouseMove(pointer.current);
    };
    if (active) {
      document.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('scroll', handleScroll, true);
      document.addEventListener('click', handleClick, true); // Capture phase to prevent default
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.cursor = 'crosshair';
    } else {
      setHighlightedElement(null);
      document.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.cursor = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.cursor = '';
    };
  }, [active, handleMouseMove, handleClick, handleKeyDown]);

  return { highlightedElement };
}

/**
 * Overlay component to render the highlight box
 */
export function ContextOverlay({
  element,
}: {
  element: ContextElement | null;
}) {
  if (!element) return null;

  return (
    <div
      id="chatwidget-overlay"
      style={{
        position: 'fixed',
        top: element.rect.top,
        left: element.rect.left,
        width: element.rect.width,
        height: element.rect.height,
        border: '2px solid #1D4ED8',
        backgroundColor: 'rgba(29, 78, 216, 0.08)',
        pointerEvents: 'none',
        zIndex: 99999,
        transition:
          'top 0.1s ease-out, left 0.1s ease-out, width 0.1s ease-out, height 0.1s ease-out',
        borderRadius: '8px',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '-24px',
          left: '0',
          backgroundColor: '#1D4ED8',
          color: 'white',
          padding: '2px 8px',
          borderRadius: '9999px',
          fontSize: '12px',
          fontWeight: 'bold',
          whiteSpace: 'nowrap',
        }}
      >
        {element.name}
      </div>
    </div>
  );
}
