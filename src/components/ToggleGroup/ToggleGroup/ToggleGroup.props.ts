import { InputProps, ViewProps } from 'app-studio';
import { SelectionMode, Shape, ToggleItem, Variant } from './ToggleGroup.type';

export type ToggleGroupVariant = Variant;
export type ToggleGroupSelectionMode = SelectionMode;

// Defines the structure for ToggleGroup component properties.
export interface ToggleGroupProps extends Omit<InputProps, 'size'> {
  // Optional shape prop to define the shape of toggle elements.
  shape?: Shape;
  // Mandatory array of items defining each toggle in the group.
  items: ToggleItem[];
  // Optional variant prop to specify the visual style of the toggle group.
  variant?: Variant;
  // Optional selection mode: defaults to 'single' for 'segmented', 'multiple' otherwise.
  selectionMode?: SelectionMode;
  // In single selection mode, whether clicking the active item clears selection. Defaults to false for 'segmented'.
  allowDeselect?: boolean;
  // Optional callback function that fires when the active toggle changes, providing the IDs of active toggles.
  onToggleChange?: (activeIds: string[]) => void;
  // Optional style overrides forwarded by callers.
  views?: any;
  // Optional opt-out for sliding indicator and press animations.
  disableMotion?: boolean;
}
// Interface extending ToggleGroup props for use in the ToggleGroupView component.
export interface ToggleGroupViewProps extends Omit<ToggleGroupProps, ''> {
  // Array storing the IDs of active toggles within the group.
  activeToggles: string[];
  setActiveToggles: React.Dispatch<React.SetStateAction<string[]>>;
  views?: {
    container?: ViewProps;
    toggle?: ViewProps;
  };
}
