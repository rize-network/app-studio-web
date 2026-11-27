import React from 'react';
import { View, useTheme, ViewProps } from 'app-studio';
import Svg, { Path } from 'react-native-svg';

type IconProps = Omit<ViewProps, 'size' | 'orientation'> & {
  size?: number | string;
  orientation?: 'up' | 'down' | 'left' | 'right';
  strokeWidth?: number | string;
  filled?: boolean;
};

function fixed(path: string, defaultStroke = 1) {
  return function FixedIcon({
    size,
    widthHeight = 24,
    orientation = 'up',
    color = 'currentColor',
    strokeWidth = defaultStroke,
    transform,
    filled = false,
    ...props
  }: IconProps) {
    const { getColor } = useTheme();
    const stroke = String(
      getColor(
        color === 'currentColor' || color === 'inherit'
          ? 'color-gray-700'
          : (color as string)
      )
    );
    const dimensions = size ?? widthHeight;
    const svgSize = typeof dimensions === 'number' ? dimensions : 24;
    const angle = { up: 0, down: 180, left: -90, right: 90 }[orientation];

    return (
      <View
        widthHeight={dimensions}
        color={color}
        alignItems="center"
        justifyContent="center"
        transform={transform}
        {...props}
      >
        <Svg
          width={svgSize}
          height={svgSize}
          viewBox="0 0 24 24"
          accessible={false}
        >
          <Path
            d={path}
            rotation={transform ? 0 : angle}
            originX={12}
            originY={12}
            fill={filled ? stroke : 'none'}
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    );
  };
}

// Metro includes all modules reachable from the dynamic icon catalogue.
export const CloseIcon = fixed('M6 6 L18 18 M18 6 L6 18', 2);
export const ChevronIcon = fixed('M5 15 L12 8 L19 15');
export const TickIcon = fixed('M5 12 L10 17 L19 7');
export const MinusIcon = fixed('M6 12 H18');

const circle = 'M22 12 A10 10 0 1 1 2 12 A10 10 0 1 1 22 12';
export const WarningIcon = fixed('M12 3 L22 21 H2 Z M12 9 V14 M12 17 V18');
export const InfoIcon = fixed(circle + ' M12 8 V9 M12 11 V16');
export const ErrorIcon = fixed(circle + ' M12 7 V13 M12 16 V17');
export const SuccessIcon = fixed(circle + ' M7 12 L10 15 L17 8');
