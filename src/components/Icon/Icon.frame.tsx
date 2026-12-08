import React from 'react';
import { View, ViewProps } from 'app-studio';
import type dynamicIconImportsType from 'lucide-react/dynamicIconImports';

// Type for valid Lucide icon names with autocomplete support
export type IconName = keyof typeof dynamicIconImportsType;

// Base icon interface with added transform and orientation.
// `name` and `size` are explicitly Omit'd from ViewProps because Icon narrows
// them: `name` → `IconName` (icon-id union), `size` → number | string.
export interface IconProps
  extends Omit<ViewProps, 'orientation' | 'name' | 'size'> {
  color?: ViewProps['color'];
  filled?: boolean;
  orientation?: 'left' | 'right' | 'up' | 'down';
  name?: IconName;
  strokeWidth?: ViewProps['strokeWidth'];
  size?: number | string;
  fallback?: React.ReactNode;
}

// Default wrapper component for consistent sizing and styling
export const IconWrapper: React.FC<IconProps> = React.memo(
  ({
    widthHeight,
    color = 'currentColor',
    transform,
    orientation = 'up',
    children,
    ...rest
  }) => (
    <View
      widthHeight={widthHeight}
      color={color}
      display="flex"
      alignItems="center"
      justifyContent="center"
      transform={
        transform
          ? transform
          : orientation === 'left'
          ? 'rotate(-90deg)'
          : orientation === 'right'
          ? 'rotate(90deg)'
          : orientation === 'up'
          ? 'rotate(0deg)'
          : orientation === 'down'
          ? 'rotate(180deg)'
          : 'none'
      }
      {...rest}
    >
      {children}
    </View>
  )
);
