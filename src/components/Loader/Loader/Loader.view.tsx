import React from 'react';
import {
  Center,
  useInView,
  useTheme,
  View,
  ViewProps,
} from 'app-studio';

import {
  DefaultSpinnerProps,
  DottedProps,
  LoaderProps,
  QuarterProps,
} from '../Loader/Loader.props';
import { Speed } from './Loader.type';
import { DefaultSizes } from './Loader.style';
import { useComponentMotion } from 'src/design-system/motion';

interface Props extends LoaderProps {
  views?: {
    container?: ViewProps;
    text?: ViewProps;
  };
}

const SPIN_DURATION_MS: Record<Speed, number> = {
  fast: 550,
  normal: 900,
  slow: 1600,
};

const isRawCssColor = (value?: string) =>
  typeof value === 'string' &&
  (/^(#|rgb\(|rgba\(|hsl\(|hsla\(|var\()/.test(value) ||
    ['black', 'currentColor', 'inherit', 'transparent', 'white'].includes(
      value
    ));

const useSpinnerLoop = (speed: Speed, disableMotion?: boolean) => {
  const { reduced, paused } = useComponentMotion(disableMotion);
  const { ref, inView } = useInView({ once: false, threshold: 0 });
  const loopProp = reduced
    ? undefined
    : speed === 'normal'
    ? ('spin' as const)
    : { preset: 'spin' as const, duration: SPIN_DURATION_MS[speed] };
  const loopPaused = !reduced && (paused || !inView);
  return { ref, loopProp, loopPaused };
};

const DefaultSpinner: React.FC<DefaultSpinnerProps> = ({
  size = 'md',
  speed = 'normal',
  color = 'theme-loading',
  themeMode: elementMode,
  disableMotion = false,
  ...props
}) => {
  const { getColor, themeMode } = useTheme();
  const { ref, loopProp, loopPaused } = useSpinnerLoop(speed, disableMotion);
  const colorStyle = isRawCssColor(color)
    ? color
    : getColor(color, {
        themeMode: elementMode ? elementMode : themeMode,
      });
  const sizeStyle = typeof size === 'number' ? size : DefaultSizes[size];

  return (
    <View
      ref={ref as any}
      as="svg"
      xmlns="http://www.w3.org/2000/svg"
      width={`${sizeStyle}px`}
      height={`${sizeStyle}px`}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colorStyle}
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
      loop={loopProp}
      loopPaused={loopPaused}
      aria-hidden="true"
      {...props}
    >
      <g id="SVGRepo_bgCarrier" strokeWidth="0" />
      <g
        id="SVGRepo_tracerCarrier"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g id="SVGRepo_iconCarrier">
        <path d="M21 12a9 9 0 11-6.219-8.56" />
      </g>
    </View>
  );
};

const Dotted: React.FC<DottedProps> = ({
  size = 'md',
  speed = 'normal',
  color = 'theme-loading',
  themeMode: elementMode,
  disableMotion = false,
  ...props
}) => {
  const { getColor, themeMode } = useTheme();
  const { ref, loopProp, loopPaused } = useSpinnerLoop(speed, disableMotion);
  const colorStyle = isRawCssColor(color)
    ? color
    : getColor(color, {
        themeMode: elementMode ? elementMode : themeMode,
      });
  const sizeStyle = typeof size === 'number' ? size : DefaultSizes[size];

  return (
    <View
      ref={ref as any}
      as="svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 50 50"
      width={`${sizeStyle}px`}
      height={`${sizeStyle}px`}
      loop={loopProp}
      loopPaused={loopPaused}
      aria-hidden="true"
      {...props}
    >
      <circle cx="10" cy="25" r="4" fill={colorStyle} />
      <circle cx="25" cy="25" r="4" fill={colorStyle} />
      <circle cx="40" cy="25" r="4" fill={colorStyle} />
    </View>
  );
};

const Quarter: React.FC<QuarterProps> = ({
  size = 'md',
  speed = 'normal',
  color = 'theme-loading',
  themeMode: elementMode,
  disableMotion = false,
  ...props
}) => {
  const { getColor, themeMode } = useTheme();
  const { ref, loopProp, loopPaused } = useSpinnerLoop(speed, disableMotion);
  const colorStyle = isRawCssColor(color)
    ? color
    : getColor(color, {
        themeMode: elementMode ? elementMode : themeMode,
      });
  const sizeStyle = typeof size === 'number' ? size : DefaultSizes[size];

  return (
    <View
      ref={ref as any}
      as="svg"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 50 50"
      width={`${sizeStyle}px`}
      height={`${sizeStyle}px`}
      loop={loopProp}
      loopPaused={loopPaused}
      aria-hidden="true"
      {...props}
    >
      <circle
        cx="25"
        cy="25"
        r="20"
        fill="none"
        stroke={colorStyle}
        strokeWidth="5"
        strokeDasharray="1,10"
      />
    </View>
  );
};

const LoaderView: React.FC<Props> = ({
  size,
  children,
  textColor,
  loaderColor,
  type = 'default',
  speed = 'normal',
  textPosition = 'right',
  disableMotion = false,
  views,
  ...props
}) => {
  const { getColor } = useTheme();
  const resolveColor = (value?: string) =>
    isRawCssColor(value) ? value : getColor(value || 'theme-loading');
  const resolvedLoaderColor = resolveColor(
    loaderColor || (props.color as string) || 'theme-loading'
  );
  const resolvedTextColor = resolveColor(
    textColor || (props.color as string) || 'theme-loading'
  );

  const spinnerProps = {
    size,
    speed,
    color: resolvedLoaderColor,
    disableMotion,
  };

  const variants = {
    default: <DefaultSpinner {...spinnerProps} />,
    dotted: <Dotted {...spinnerProps} />,
    quarter: <Quarter {...spinnerProps} />,
  };

  return (
    <Center
      role="status"
      aria-live="polite"
      gap={10}
      flexDirection={
        textPosition === 'top' || textPosition === 'bottom' ? 'column' : 'row'
      }
      {...props}
      {...views?.container}
    >
      {(textPosition === 'left' || textPosition === 'top') && children && (
        <View color={resolvedTextColor} {...views?.text}>
          {children}
        </View>
      )}
      {variants[type]}
      {(textPosition === 'right' || textPosition === 'bottom') && children && (
        <View color={resolvedTextColor} {...views?.text}>
          {children}
        </View>
      )}
    </Center>
  );
};

export default LoaderView;
