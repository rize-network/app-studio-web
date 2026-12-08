import type { ViewProps } from 'app-studio';
// Defines an interface for styles where keys are string properties and values are React.CSSProperties
export type Styles = {
  // Allows for any key to be used as long as it maps to a set of React.CSSProperties
  [key: string]: React.CSSProperties;
};
// A style object spread onto an app-studio element: element props, or plain CSS
// without `scale` (app-studio types it as a number).
type ElementStyle = ViewProps | Omit<React.CSSProperties, 'scale'>;
// Defines specific style properties for various parts of the ComboBox component
export type ComboBoxStyles = {
  // Style for the container element of the ComboBox
  container?: React.CSSProperties;
  // Style for the label of the ComboBox which can be of any type
  label?: any;
  // Style for the dropdown element of the ComboBox
  dropdown?: ElementStyle;
  // Style for each item within the ComboBox dropdown
  item?: ElementStyle;
  // Style for the container of the label element within the ComboBox
  labelContainer?: ElementStyle;
  // Style for the text property, which can accept any type, potentially allowing for extended customization.
  text?: any;
};
