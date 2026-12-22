import React, { createContext, useContext, useEffect } from 'react';
import { View, Horizontal, Vertical } from 'app-studio';
import {
  ResizableProps,
  ResizablePanelProps,
  ResizableHandleProps,
} from './Resizable.props';
import {
  ResizableOrientations,
  HandleVariants,
  HandleIconStyles,
} from './Resizable.style';
import { ResizableContextType } from './Resizable.type';
import { parsePanelSize } from './Resizable.state';

const ResizableContext = createContext<ResizableContextType>({
  orientation: 'horizontal',
  size: 'md',
  variant: 'default',
  isResizing: false,
  setIsResizing: () => {},
  registerPanel: () => {},
  unregisterPanel: () => {},
  getPanelSize: () => 0,
  setPanelSize: () => {},
  isPanelCollapsed: () => false,
  togglePanelCollapse: () => {},
  startResize: () => {},
  onResize: () => {},
  endResize: () => {},
});

export const useResizableContext = () => useContext(ResizableContext);

export const ResizableProvider: React.FC<{
  value: ResizableContextType;
  children: React.ReactNode;
}> = ({ value, children }) => {
  return (
    <ResizableContext.Provider value={value}>
      {children}
    </ResizableContext.Provider>
  );
};

export const ResizablePanel: React.FC<ResizablePanelProps> = ({
  children,
  id,
  defaultSize,
  minSize,
  maxSize,
  collapsible,
  defaultCollapsed,
  onCollapseChange,
  views,
  ...props
}) => {
  const {
    orientation,
    registerPanel,
    unregisterPanel,
    getPanelSize,
    isPanelCollapsed,
    togglePanelCollapse,
  } = useResizableContext();
  const initialSize = parsePanelSize(defaultSize);
  useEffect(() => {
    registerPanel(
      id,
      initialSize,
      minSize,
      maxSize,
      collapsible,
      defaultCollapsed
    );
  }, [
    id,
    initialSize,
    minSize,
    maxSize,
    collapsible,
    defaultCollapsed,
    registerPanel,
  ]);
  useEffect(() => () => unregisterPanel(id), [id, unregisterPanel]);
  const size = getPanelSize(id);
  const isCollapsed = isPanelCollapsed(id);
  useEffect(() => {
    if (onCollapseChange && isCollapsed !== undefined) {
      onCollapseChange(isCollapsed);
    }
  }, [isCollapsed, onCollapseChange]);
  if (isCollapsed) {
    return (
      <View
        width={orientation === 'horizontal' ? 10 : '100%'}
        height={orientation === 'vertical' ? 10 : '100%'}
        backgroundColor="color-gray-200"
        onPress={() => togglePanelCollapse(id)}
        onClick={() => togglePanelCollapse(id)}
        {...views?.collapsedPanel}
        {...props}
      />
    );
  }
  return (
    <View
      // Grows by its share, so the panels always fill the container.
      flex={size || 1}
      width={orientation === 'vertical' ? '100%' : undefined}
      height={orientation === 'horizontal' ? '100%' : undefined}
      overflow="hidden"
      {...views?.panel}
      {...props}
    >
      {children}
    </View>
  );
};

export const ResizableHandle: React.FC<ResizableHandleProps> = ({
  id,
  position = 'both',
  disabled = false,
  withVisualIndicator = true,
  withCollapseButton = false,
  collapseTarget,
  views,
  ...props
}) => {
  const {
    orientation,
    variant,
    startResize,
    onResize,
    endResize,
    isPanelCollapsed,
    togglePanelCollapse,
  } = useResizableContext();
  const getPanelToCollapse = () => {
    if (collapseTarget) return collapseTarget;
    const handleNumMatch = id.match(/\d+$/);
    if (!handleNumMatch) return '';
    const handleIndex = parseInt(handleNumMatch[0], 10);
    if (isNaN(handleIndex)) return '';
    return `panel${handleIndex}`;
  };
  const panelToCollapse = getPanelToCollapse();
  const handleTouchStart = (e: any) => {
    if (disabled) return;
    const touch = e.nativeEvent?.touches?.[0];
    if (!touch) return;
    const clientPosition =
      orientation === 'horizontal' ? touch.pageX : touch.pageY;
    startResize(id, clientPosition);
  };
  const handleTouchMove = (e: any) => {
    const touch = e.nativeEvent?.touches?.[0];
    if (disabled || !touch) return;
    onResize(orientation === 'horizontal' ? touch.pageX : touch.pageY);
  };
  return (
    <View
      alignItems="center"
      justifyContent="center"
      position="relative"
      {...HandleVariants[variant]}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={endResize}
      onTouchCancel={endResize}
      opacity={disabled ? 0.5 : 1}
      {...views?.handle}
      {...props}
    >
      {withVisualIndicator && (
        <View
          alignItems="center"
          justifyContent="center"
          width={orientation === 'horizontal' ? '100%' : 'auto'}
          height={orientation === 'vertical' ? '100%' : 'auto'}
          {...views?.handleIcon}
        >
          {orientation === 'horizontal' ? (
            <Horizontal gap={1}>
              <View {...HandleIconStyles.horizontal} />
              <View {...HandleIconStyles.horizontal} />
            </Horizontal>
          ) : (
            <Vertical gap={1}>
              <View {...HandleIconStyles.vertical} />
              <View {...HandleIconStyles.vertical} />
            </Vertical>
          )}
        </View>
      )}
      {withCollapseButton && panelToCollapse && (
        <View
          position="absolute"
          width={16}
          height={16}
          borderRadius={9999}
          backgroundColor="color-gray-100"
          borderWidth={1}
          borderColor="color-gray-300"
          alignItems="center"
          justifyContent="center"
          onPress={() => togglePanelCollapse(panelToCollapse)}
          onClick={() => togglePanelCollapse(panelToCollapse)}
          {...views?.collapseIcon}
        />
      )}
    </View>
  );
};

export const ResizableView: React.FC<
  ResizableProps & {
    containerRef: React.RefObject<any>;
  }
> = ({
  children,
  orientation = 'horizontal',
  size = 'md',
  variant = 'default',
  containerRef,
  views,
  ...props
}) => {
  const Container = orientation === 'horizontal' ? Horizontal : Vertical;
  const { setContainerSize } = useResizableContext();
  return (
    <Container
      onLayout={(event: any) => {
        const layout = event.nativeEvent?.layout;
        if (!layout) return;
        setContainerSize?.(
          orientation === 'horizontal' ? layout.width : layout.height
        );
      }}
      ref={containerRef}
      width="100%"
      height="100%"
      position="relative"
      overflow="hidden"
      {...ResizableOrientations[orientation]}
      {...views?.container}
      {...props}
    >
      {children}
    </Container>
  );
};
