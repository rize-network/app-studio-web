import React from 'react';
import { useTheme } from 'app-studio';
import {
  Check,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  Info,
  Minus,
  TriangleAlert,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { IconWrapper } from './Icon.frame';
import type { IconProps } from './Icon.frame';

function fixed(Glyph: LucideIcon, defaultStroke = 1) {
  return function FixedIcon({
    widthHeight = 24,
    color = 'currentColor',
    filled = false,
    strokeWidth = defaultStroke,
    size,
    ...props
  }: Omit<IconProps, 'name' | 'fallback'>) {
    const { getColor } = useTheme();
    // `stroke="inherit"` takes the stroke of the parent, which is none: the
    // glyph would not be drawn. `currentColor` is the text color around it.
    const stroke =
      color === 'inherit' ? 'currentColor' : getColor(color as string);
    const iconSize = size || widthHeight;
    return (
      <IconWrapper widthHeight={iconSize} color={color} {...props}>
        <Glyph
          size={iconSize as number | string}
          color={stroke}
          fill={filled ? stroke : 'none'}
          strokeWidth={strokeWidth as number | string}
        />
      </IconWrapper>
    );
  };
}

export const CloseIcon = fixed(X, 2);
export const ChevronIcon = fixed(ChevronUp);
export const TickIcon = fixed(Check);
export const MinusIcon = fixed(Minus);
export const WarningIcon = fixed(TriangleAlert);
export const InfoIcon = fixed(Info);
export const ErrorIcon = fixed(CircleAlert);
export const SuccessIcon = fixed(CircleCheck);
