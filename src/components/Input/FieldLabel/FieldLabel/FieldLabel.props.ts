import React from 'react';
import { Size } from '../../Input.type';
import { ViewProps } from 'app-studio';

export interface LabelProps extends Omit<ViewProps, 'size'> {
  /**
   * The content to be rendered inside the Label.
   */
  children?: React.ReactNode;

  /**
   * Indicates whether the field has an error.
   */
  error?: boolean;

  /**
   * The size of the Label
   */
  size?: Size;
  /**
   * The color of the Label
   */
  color?: ViewProps['color'];
  /**
   * CSS styles applied to the Label
   */
  views?: { label?: ViewProps };
  /**
   * Helper text rendered below the label (hint / error / explanation).
   */
  helperText?: React.ReactNode;
}
