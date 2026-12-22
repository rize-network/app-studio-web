import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Orientation, PanelInfo, ResizableStorage } from './Resizable.type';
const createDefaultStorage = (): ResizableStorage => ({
  getItem: (id: string) => {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(`resizable-${id}`);
    } catch (e) {
      console.warn('Failed to access localStorage:', e);
      return null;
    }
  },
  setItem: (id: string, value: string) => {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(`resizable-${id}`, value);
    } catch (e) {
      console.warn('Failed to write to localStorage:', e);
    }
  },
});

/** Reads `30`, `'30%'` or `'30px'` as a share. Zero means "not specified". */
export const parsePanelSize = (size?: number | string): number => {
  const value = typeof size === 'string' ? parseFloat(size) : size;
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? value
    : 0;
};

/** Gives the panels that did not ask for a size an equal part of what is left. */
export const distributeSizes = (sizes: number[]): number[] => {
  const missing = sizes.filter((size) => size === 0).length;
  if (missing === 0) return sizes;
  const claimed = sizes.reduce((sum, size) => sum + size, 0);
  const share =
    claimed < 100
      ? (100 - claimed) / missing
      : claimed / (sizes.length - missing);
  return sizes.map((size) => size || share);
};

interface ResizeSession {
  handleId: string;
  index: number;
  startPosition: number;
  startSizes: number[];
  unitsPerPixel: number;
}

// This file encapsulates the state management logic for the Resizable component, providing a custom hook (`useResizableState`) to manage panel sizes, resizing operations, collapse states, and optional persistence of settings.
//
// Sizes are shares, not pixels: every panel grows by its size, so the panels
// always fill the container and keep their proportions when it changes.
// Only `minSize`, `maxSize` and the pointer are in pixels.
export const useResizableState = (
  orientation: Orientation,
  defaultSizes?: (number | string)[],
  onSizesChange?: (sizes: number[]) => void,
  defaultMinSize: number = 50,
  defaultMaxSize: number = Infinity,
  collapsible: boolean = false,
  autoSaveId?: string,
  storage?: ResizableStorage,
  keyboardResizeBy: number = 10
) => {
  const [isResizing, setIsResizing] = useState(false);
  const [panels, setPanels] = useState<PanelInfo[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const measuredSizeRef = useRef(0);
  const sessionRef = useRef<ResizeSession | null>(null);
  const panelsRef = useRef(panels);
  panelsRef.current = panels;
  const onSizesChangeRef = useRef(onSizesChange);
  onSizesChangeRef.current = onSizesChange;
  const storageRef = useRef<ResizableStorage | null>(
    storage || (typeof window !== 'undefined' ? createDefaultStorage() : null)
  );

  const updatePanels = useCallback((next: PanelInfo[]) => {
    panelsRef.current = next;
    setPanels(next);
  }, []);

  const getOwnElements = useCallback((attribute: string) => {
    const container = containerRef.current;
    if (!container?.children) return [];
    return Array.from(container.children).filter((child) =>
      child.hasAttribute(attribute)
    ) as HTMLElement[];
  }, []);

  // React Native has no element to measure, so its view reports the size.
  const setContainerSize = useCallback((size: number) => {
    measuredSizeRef.current = size;
  }, []);

  const getAvailablePixels = useCallback(() => {
    const elements = getOwnElements('data-resizable-panel');
    if (elements.length === 0) return measuredSizeRef.current;
    return elements.reduce((sum, element) => {
      if (element.getAttribute('data-resizable-panel') === 'collapsed') {
        return sum;
      }
      const rect = element.getBoundingClientRect();
      return sum + (orientation === 'horizontal' ? rect.width : rect.height);
    }, 0);
  }, [getOwnElements, orientation]);

  // A handle moves the edge between its two neighbours, whatever its id says.
  const getHandleIndex = useCallback(
    (handleId: string) => {
      const container = containerRef.current;
      if (container?.children) {
        let panelsBefore = 0;
        for (const child of Array.from(container.children)) {
          if (child.hasAttribute('data-resizable-panel')) panelsBefore += 1;
          if (child.getAttribute('data-resizable-handle') === handleId) {
            return panelsBefore - 1;
          }
        }
      }
      const digits = handleId.match(/\d+$/);
      return digits ? parseInt(digits[0], 10) - 1 : 0;
    },
    [containerRef]
  );

  const loadSavedSizes = useCallback(() => {
    if (!autoSaveId || !storageRef.current) return null;
    const savedData = storageRef.current.getItem(autoSaveId);
    if (!savedData) return null;
    try {
      const parsed = JSON.parse(savedData);
      return Array.isArray(parsed.sizes) ? parsed.sizes : null;
    } catch (e) {
      console.warn('Failed to parse saved panel sizes:', e);
      return null;
    }
  }, [autoSaveId]);

  const registerPanel = useCallback(
    (
      id: string,
      initialSize: number,
      minSize?: number,
      maxSize?: number,
      panelCollapsible?: boolean,
      defaultCollapsed?: boolean
    ) => {
      setPanels((prevPanels) => {
        const settings = {
          minSize: minSize ?? defaultMinSize,
          maxSize: maxSize ?? defaultMaxSize,
          collapsible: panelCollapsible ?? collapsible,
        };
        if (prevPanels.some((panel) => panel.id === id)) {
          return prevPanels.map((panel) =>
            panel.id === id ? { ...panel, ...settings } : panel
          );
        }
        return [
          ...prevPanels,
          {
            id,
            size: initialSize,
            ...settings,
            collapsed: Boolean(settings.collapsible && defaultCollapsed),
          },
        ];
      });
    },
    [defaultMinSize, defaultMaxSize, collapsible]
  );
  const unregisterPanel = useCallback((id: string) => {
    setPanels((prevPanels) => prevPanels.filter((panel) => panel.id !== id));
  }, []);
  const getPanelSize = useCallback(
    (id: string) => panels.find((panel) => panel.id === id)?.size ?? 0,
    [panels]
  );
  const setPanelSize = useCallback((id: string, size: number) => {
    setPanels((prevPanels) =>
      prevPanels.map((panel) => (panel.id === id ? { ...panel, size } : panel))
    );
  }, []);
  const isPanelCollapsed = useCallback(
    (id: string) => Boolean(panels.find((panel) => panel.id === id)?.collapsed),
    [panels]
  );
  const togglePanelCollapse = useCallback((id: string) => {
    setPanels((prevPanels) =>
      prevPanels.map((panel) =>
        panel.id === id && panel.collapsible
          ? { ...panel, collapsed: !panel.collapsed }
          : panel
      )
    );
  }, []);

  // Moves an edge by a number of pixels. What one panel gains, its neighbour
  // loses, and the move stops where either of them reaches its limit.
  const moveEdge = useCallback(
    (session: ResizeSession, pixels: number) => {
      const { index, startSizes, unitsPerPixel } = session;
      const current = panelsRef.current[index];
      const next = panelsRef.current[index + 1];
      if (!current || !next || current.collapsed || next.collapsed) return;
      if (!Number.isFinite(unitsPerPixel) || unitsPerPixel <= 0) return;

      const start = startSizes[index];
      const nextStart = startSizes[index + 1];
      const limit = (value: number | undefined, fallback: number) =>
        (value ?? fallback) * unitsPerPixel;
      const lowest = Math.max(
        limit(current.minSize, defaultMinSize) - start,
        nextStart - limit(next.maxSize, defaultMaxSize)
      );
      const highest = Math.min(
        limit(current.maxSize, defaultMaxSize) - start,
        nextStart - limit(next.minSize, defaultMinSize)
      );
      if (lowest > highest) return;
      const delta = Math.min(highest, Math.max(lowest, pixels * unitsPerPixel));
      updatePanels(
        panelsRef.current.map((panel, panelIndex) => {
          if (panelIndex === index) return { ...panel, size: start + delta };
          if (panelIndex === index + 1) {
            return { ...panel, size: nextStart - delta };
          }
          return panel;
        })
      );
    },
    [defaultMinSize, defaultMaxSize, updatePanels]
  );

  const createSession = useCallback(
    (handleId: string, startPosition: number): ResizeSession => {
      const openUnits = panelsRef.current.reduce(
        (sum, panel) => (panel.collapsed ? sum : sum + panel.size),
        0
      );
      return {
        handleId,
        index: getHandleIndex(handleId),
        startPosition,
        startSizes: panelsRef.current.map((panel) => panel.size),
        unitsPerPixel: openUnits / getAvailablePixels(),
      };
    },
    [getAvailablePixels, getHandleIndex]
  );

  const reportSizes = useCallback(() => {
    onSizesChangeRef.current?.(panelsRef.current.map((panel) => panel.size));
  }, []);

  const startResize = useCallback(
    (handleId: string, clientPosition: number) => {
      sessionRef.current = createSession(handleId, clientPosition);
      setIsResizing(true);
    },
    [createSession]
  );
  const onResize = useCallback(
    (clientPosition: number) => {
      const session = sessionRef.current;
      if (!session) return;
      moveEdge(session, clientPosition - session.startPosition);
    },
    [moveEdge]
  );
  const endResize = useCallback(() => {
    if (!sessionRef.current) return;
    sessionRef.current = null;
    setIsResizing(false);
    reportSizes();
  }, [reportSizes]);
  const cancelResize = useCallback(() => {
    const session = sessionRef.current;
    if (!session) return;
    sessionRef.current = null;
    setIsResizing(false);
    updatePanels(
      panelsRef.current.map((panel, index) => ({
        ...panel,
        size: session.startSizes[index] ?? panel.size,
      }))
    );
  }, [updatePanels]);

  // Handles one key press on a focused handle. Returns whether it was used.
  const resizeWithKey = useCallback(
    (handleId: string, key: string) => {
      const [backward, forward] =
        orientation === 'horizontal'
          ? ['ArrowLeft', 'ArrowRight']
          : ['ArrowUp', 'ArrowDown'];
      const pixels =
        key === backward
          ? -keyboardResizeBy
          : key === forward
          ? keyboardResizeBy
          : key === 'Home'
          ? -Number.MAX_SAFE_INTEGER
          : key === 'End'
          ? Number.MAX_SAFE_INTEGER
          : 0;
      if (pixels === 0) return false;
      moveEdge(createSession(handleId, 0), pixels);
      reportSizes();
      return true;
    },
    [createSession, keyboardResizeBy, moveEdge, orientation, reportSizes]
  );

  // How far a handle sits between its two panels, from 0 to 100.
  const getHandleValue = useCallback(
    (handleId: string) => {
      const index = getHandleIndex(handleId);
      const current = panels[index];
      const next = panels[index + 1];
      if (!current || !next) return undefined;
      const currentSize = current.collapsed ? 0 : current.size;
      const total = currentSize + (next.collapsed ? 0 : next.size);
      return total > 0 ? Math.round((currentSize / total) * 100) : undefined;
    },
    [getHandleIndex, panels]
  );

  useEffect(() => {
    if (!isResizing || typeof document === 'undefined') return;
    const position = (point: { clientX: number; clientY: number }) =>
      orientation === 'horizontal' ? point.clientX : point.clientY;
    const handleMouseMove = (e: MouseEvent) => onResize(position(e));
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) onResize(position(e.touches[0]));
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelResize();
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('touchmove', handleTouchMove);
    document.addEventListener('mouseup', endResize);
    document.addEventListener('touchend', endResize);
    document.addEventListener('touchcancel', cancelResize);
    document.addEventListener('keydown', handleKeyDown);
    const { cursor, userSelect } = document.body.style;
    document.body.style.cursor =
      orientation === 'horizontal' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('mouseup', endResize);
      document.removeEventListener('touchend', endResize);
      document.removeEventListener('touchcancel', cancelResize);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.cursor = cursor;
      document.body.style.userSelect = userSelect;
    };
  }, [isResizing, orientation, onResize, endResize, cancelResize]);

  // Compared by value: `defaultSizes={[60, 40]}` is a new array on each render
  // and must not undo what the person just resized.
  const defaultSizesKey = defaultSizes ? JSON.stringify(defaultSizes) : '';
  const panelIdsKey = panels.map((panel) => panel.id).join('\n');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!panelIdsKey) return;
    const requested: (number | string)[] = defaultSizesKey
      ? JSON.parse(defaultSizesKey)
      : [];
    const savedSizes = loadSavedSizes();
    setPanels((prevPanels) => {
      const sizes = distributeSizes(
        prevPanels.map((panel, index) =>
          index < requested.length
            ? parsePanelSize(requested[index])
            : parsePanelSize(panel.size)
        )
      );
      return prevPanels.map((panel, index) => {
        const saved = savedSizes?.find((item: any) => item.id === panel.id);
        return {
          ...panel,
          size: parsePanelSize(saved?.size) || sizes[index],
          collapsed: saved ? Boolean(saved.collapsed) : panel.collapsed,
        };
      });
    });
    setReady(true);
  }, [panelIdsKey, defaultSizesKey, loadSavedSizes]);

  useEffect(() => {
    if (!ready || !autoSaveId || isResizing || !storageRef.current) return;
    storageRef.current.setItem(
      autoSaveId,
      JSON.stringify({
        sizes: panels.map((panel) => ({
          id: panel.id,
          size: panel.size,
          collapsed: panel.collapsed || false,
        })),
      })
    );
  }, [ready, panels, autoSaveId, isResizing]);

  return useMemo(
    () => ({
      isResizing,
      setIsResizing,
      containerRef,
      panels,
      registerPanel,
      unregisterPanel,
      getPanelSize,
      setPanelSize,
      setContainerSize,
      isPanelCollapsed,
      togglePanelCollapse,
      getHandleIndex,
      getHandleValue,
      resizeWithKey,
      startResize,
      onResize,
      endResize,
    }),
    [
      isResizing,
      panels,
      registerPanel,
      unregisterPanel,
      getPanelSize,
      setPanelSize,
      setContainerSize,
      isPanelCollapsed,
      togglePanelCollapse,
      getHandleIndex,
      getHandleValue,
      resizeWithKey,
      startResize,
      onResize,
      endResize,
    ]
  );
};
