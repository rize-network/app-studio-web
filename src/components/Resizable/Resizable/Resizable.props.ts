import { ViewProps } from 'app-studio';
import React from 'react';
import {
  Orientation,
  HandlePosition,
  Size,
  Variant,
  ResizableStyles,
  ResizableStorage,
} from './Resizable.type';
export interface ResizableProps {
  // Defines the content to be rendered inside the Resizable component.
  children: React.ReactNode;
  // Specifies the orientation of the resizable panels (horizontal or vertical).
  orientation?: Orientation;
  // Sets a predefined size configuration for the resizable panels.
  size?: Size;
  // Determines the visual style or behavior variant of the resizable component.
  variant?: Variant;
  // Provides initial sizes for the panels, as percentages (`30` or `'30%'`). The panels always fill the container.
  defaultSizes?: (number | string)[];
  // Callback function invoked after a resize, with the new sizes in the same unit as `defaultSizes`.
  onSizesChange?: (sizes: number[]) => void;
  // Sets the minimum size of every panel, in pixels.
  minSize?: number;
  // Sets the maximum size of every panel, in pixels.
  maxSize?: number;
  // Enables or disables the ability for panels to be collapsed.
  collapsible?: boolean;
  // An ID used to automatically save and restore panel sizes.
  autoSaveId?: string;
  // Specifies the storage mechanism for saving and restoring panel states.
  storage?: ResizableStorage;
  // Defines how many pixels one arrow key press moves a handle.
  keyboardResizeBy?: number;
  // Allows custom styling for different parts of the Resizable component.
  views?: ResizableStyles;
  [key: string]: any;
}
export interface ResizablePanelProps {
  // Defines the content to be rendered inside the ResizablePanel component.
  children: React.ReactNode;
  // A unique identifier for the resizable panel.
  id: string;
  // Sets the initial size for this specific panel, as a percentage (`30` or `'30%'`).
  defaultSize?: number | string;
  // Sets the minimum size allowed for this panel, in pixels.
  minSize?: number;
  // Sets the maximum size allowed for this panel, in pixels.
  maxSize?: number;
  // Enables or disables the ability for this panel to be collapsed.
  collapsible?: boolean;
  // Specifies if the panel should be collapsed by default on initial render.
  defaultCollapsed?: boolean;
  // Callback function invoked when the collapsed state of the panel changes.
  onCollapseChange?: (collapsed: boolean) => void;
  // Allows custom styling for the panel and its collapsed state.
  views?: {
    panel?: ViewProps;
    collapsedPanel?: ViewProps;
  };
  [key: string]: any;
}
export interface ResizableHandleProps {
  // A unique identifier for the resizable handle.
  id: string;
  // Specifies the position of the handle relative to the panel it controls.
  position?: HandlePosition;
  // Disables the handle, preventing interaction and resizing.
  disabled?: boolean;
  // Determines if the handle should display a visual indicator during resize.
  withVisualIndicator?: boolean;
  // Enables or disables the collapse button on the handle.
  withCollapseButton?: boolean;
  // Specifies which panel this handle should collapse when its button is pressed.
  collapseTarget?: string;
  // Allows custom styling for the handle, its icon, and the collapse icon.
  views?: {
    handle?: ViewProps;
    handleIcon?: ViewProps;
    collapseIcon?: ViewProps;
  };
  [key: string]: any;
}
export interface ResizableType extends React.FC<ResizableProps> {
  Panel: React.FC<ResizablePanelProps>;
  Handle: React.FC<ResizableHandleProps>;
}
