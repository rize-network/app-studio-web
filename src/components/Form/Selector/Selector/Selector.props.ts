import { Elevation } from '../../../../utils/elevation';
import { InputProps, Shadow, ViewProps } from 'app-studio';
import { SelectorStyles, Shape, Size, Variant, Option } from './Selector.type';
export interface SelectorProps
  extends Omit<
    InputProps,
    'size' | 'shadow' | 'value' | 'defaultValue' | 'onChange'
  > {
  // The selected option's value, when the parent owns it. Pair it with `onChange`.
  value?: string | string[];
  // The option selected at first, when the selector owns its value. Defaults to the first option.
  defaultValue?: string | string[];
  // Unique identifier for the selector input.
  id?: string;
  // Indicates if the selector is in an error state.
  error?: boolean;
  // Name attribute for the selector input.
  name?: string;
  // Text label for the selector.
  label?: string;
  // Supplementary text displayed below the selector.
  helperText?: string;
  // Placeholder text shown when no option is selected.
  placeholder?: string;
  // Array of selectable options for the component.
  options: Option[];
  /** Has no effect: a selector holds one choice. Use `Select` for several. */
  isMulti?: boolean;
  // Specifies if the selector is read-only.
  isReadOnly?: boolean;
  // Specifies if the selector is disabled.
  isDisabled?: boolean;
  /**
   * Called with the selected option's `value` — never the DOM event, so
   * `e.target.value` is a compile error. Typed rather than `any` so a
   * DOM-shaped handler fails to build instead of failing silently.
   */
  onChange?: (value: string) => void;
  /** Has no effect yet. Style the options with `views.item`. */
  shape?: Shape;
  /** Has no effect yet. Style the options with `views.item`. */
  variant?: Variant;
  // Custom styles to apply to different parts of the selector.
  views?: SelectorStyles;
  /** Has no effect yet. Style the options with `views.item`. */
  size?: Size;
  // Applies a shadow effect to the selector.
  shadow?: Shadow | Elevation | ViewProps;
  // Determines if the options dropdown should be scrollable.
  isScrollable?: boolean;
}
export interface SelectorViewProps extends SelectorProps {
  // The currently selected value(s) of the selector.
  value: string | Array<string>;
  // Function to update the selected value(s).
  setValue: (value: string | string[]) => void;
  // Boolean indicating if the dropdown is hidden.
  hide: boolean;
  // Function to control the visibility of the dropdown.
  setHide: (hide: boolean) => void;
  // Boolean indicating if the selector is currently hovered.
  isHovered: boolean;
  // Function to update the hover state.
  setIsHovered: (hovered: boolean) => void;
  // Boolean indicating if the selector is currently focused.
  isFocused: boolean;
  // Function to update the focus state.
  setIsFocused: (focused: boolean) => void;
}
export interface SelectorBoxProps {
  // Array of selectable options for the component.
  options: Option[];
  // The currently selected value(s) of the selector.
  value?: string | Array<string>;
  // Placeholder text shown when no option is selected.
  placeholder?: string;
  // Custom styles to apply to different parts of the selector box.
  views?: SelectorStyles;
  // Defines the size of the selector box.
  size?: Size;
}
export interface MultiSelectorProps extends Omit<InputProps, 'size'> {
  // The currently selected option in a multi-select context.
  option: string;
  // Defines the size of the multi-selector item.
  size?: Size;
}
export interface ItemProps extends Omit<InputProps, 'size' | 'style'> {
  // The specific option data for the item.
  option: Option;
  // Defines the size of the item.
  size?: Size;
  // Custom styles to apply to the item.
  style?: SelectorStyles;
}
export interface HiddenSelectorProps
  extends Omit<InputProps, 'size' | 'value' | 'onChange'> {
  // Unique identifier for the hidden selector input.
  id?: string;
  // Name attribute for the hidden selector input.
  name?: string;
  // The currently selected value(s) for the hidden input.
  value: string | Array<string>;
  // Determines if multiple options can be selected, affecting how value is handled.
  isMulti?: boolean;
  // Callback function triggered when the selected value changes.
  onChange?(value: string | string[]): void;
  // Array of available options, relevant for internal value handling.
  options: Option[];
}
export interface DropDownProps extends Omit<InputProps, 'size'> {
  // Defines the size of the dropdown.
  size?: Size;
  // Array of options to display in the dropdown.
  options: Option[];
  // Custom styles to apply to different parts of the dropdown.
  views?: SelectorStyles;
}
