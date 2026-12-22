/**
 * ButtonView component – minimal and design‑system aligned.
 * - Chooses a **main color** with priority: `backgroundColor` → `color` → `theme-primary`.
 * - Uses `getButtonVariants` to derive base/hover/active styles per variant.
 */

import React, { useMemo } from 'react';
import { Element, Horizontal, Presence, Vertical, View } from 'app-studio';
import type { KeyframesConfig } from 'app-studio';
import type { LinkProps } from '../../Link/Link/Link.props';
import { Loader } from '../../Loader/Loader';
import { ButtonProps } from './Button.props';
import { LoaderProps } from '../../Loader/Loader/Loader.props';
import {
  ButtonSizes,
  ButtonShapes,
  IconSizes,
  getButtonVariants,
  cssVar,
} from './Button.style';
import {
  useDesignSystem,
  deepMerge,
  mergeDesignSystemViews,
} from 'src/design-system/theme';
import { MotionScope, useComponentMotion } from 'src/design-system/motion';
import { Variant } from './Button.type';

const LOADER_ENTER = {
  from: { opacity: 0, scale: 0.84 },
  duration: 'fast' as const,
  ease: 'out' as const,
};

const LOADER_EXIT = {
  from: { opacity: 0, scale: 0.84 },
  duration: 'fast' as const,
  ease: 'out' as const,
};

// Exact numeric spinner diameter per button size so toggling `isLoading` never
// increases button height or width (matches ShareButton's icon scale & line-height).
const BUTTON_LOADER_PX: Record<NonNullable<ButtonProps['size']>, number> = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
};

// --- Helper: Button Content ---
// Renders the inner content: Loader, Icon, and Children without width jumps.
const ButtonContent: React.FC<{
  children: React.ReactNode;
  icon?: React.ReactNode;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  isLoading?: boolean;
  iconPosition?: string;
  loaderPosition?: string;
  size?: ButtonProps['size'];
  resolvedTextColor: string;
  isIconRounded?: boolean;
  loaderProps?: LoaderProps;
  views?: any;
  disableMotion?: boolean;
}> = React.memo(
  ({
    children,
    icon,
    leftIcon,
    rightIcon,
    isLoading,
    iconPosition = 'left',
    loaderPosition = 'left',
    size = 'md',
    resolvedTextColor,
    isIconRounded,
    loaderProps,
    views,
    disableMotion = false,
  }) => {
    const { transition } = useComponentMotion(disableMotion);
    const Wrapper = ['left', 'right'].includes(iconPosition)
      ? Horizontal
      : Vertical;
    const sizeStyles = ButtonSizes[size];
    const loaderSize = BUTTON_LOADER_PX[size] ?? 16;
    const hasSwapIcon = Boolean(icon);
    const isLeadingIcon = hasSwapIcon && ['left', 'top'].includes(iconPosition);
    const isTrailingIcon =
      hasSwapIcon && ['right', 'bottom'].includes(iconPosition);

    const renderLoaderNode = () => (
      <Loader
        size={loaderSize}
        color={resolvedTextColor}
        {...loaderProps}
        {...views?.loader}
      />
    );

    // When an `icon` prop is provided, render the loader in an absolute overlay
    // centered over the icon slot so toggling `isLoading` preserves exact width & height (0px shift).
    const renderIconOrLoaderSlot = () => (
      <View
        position="relative"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        color={resolvedTextColor}
        {...views?.icon}
      >
        <View
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          opacity={isLoading ? 0 : 1}
          scale={isLoading ? 0.82 : 1}
          transition={transition('fast')}
          aria-hidden={isLoading ? true : undefined}
        >
          {icon}
        </View>
        <Presence
          show={Boolean(isLoading)}
          enter={LOADER_ENTER}
          exit={LOADER_EXIT}
          unmountOnExit
        >
          <View
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            left={0}
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
            pointerEvents="none"
          >
            {renderLoaderNode()}
          </View>
        </Presence>
      </View>
    );

    const useOverlayLoader = !hasSwapIcon && loaderPosition !== undefined;
    const overlayActive = Boolean(isLoading && useOverlayLoader);

    const row = (
      <Wrapper
        gap={8}
        alignItems="center"
        justifyContent="center"
        fontSize={sizeStyles.fontSize}
        fontWeight={sizeStyles.fontWeight}
        lineHeight={sizeStyles.lineHeight}
        letterSpacing={sizeStyles.letterSpacing}
        whiteSpace="nowrap"
        color={resolvedTextColor}
        opacity={overlayActive ? 0 : 1}
        scale={overlayActive ? 0.96 : 1}
        transition={transition('fast')}
        {...views?.content}
      >
        {leftIcon && (
          <View color={resolvedTextColor} {...views?.icon}>
            {leftIcon}
          </View>
        )}

        {isLeadingIcon && renderIconOrLoaderSlot()}

        {children}

        {isTrailingIcon && renderIconOrLoaderSlot()}

        {rightIcon && (
          <View color={resolvedTextColor} {...views?.icon}>
            {rightIcon}
          </View>
        )}
      </Wrapper>
    );

    if (!useOverlayLoader) {
      return row;
    }

    // Without a swappable icon, center the loader in an absolute overlay over
    // the faded label so toggling `isLoading` preserves exact width & height (CLS = 0).
    return (
      <View
        position="relative"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
      >
        {row}
        <Presence
          show={overlayActive}
          enter={LOADER_ENTER}
          exit={LOADER_EXIT}
          unmountOnExit
        >
          <View
            position="absolute"
            top={0}
            right={0}
            bottom={0}
            left={0}
            display="inline-flex"
            alignItems="center"
            justifyContent="center"
            pointerEvents="none"
          >
            {renderLoaderNode()}
          </View>
        </Presence>
      </View>
    );
  }
);

// --- Animation Logic moved to StandardButton ---

// --- Variant: Standard Button ---
// --- Helpers ---

// Helper to calculate numeric border radius
const getNumericBorderRadius = (shape: string): number => {
  const shapeValue = ButtonShapes[shape as keyof typeof ButtonShapes];
  if (typeof shapeValue === 'number') return shapeValue;
  if (typeof shapeValue === 'string') return parseInt(shapeValue, 10) || 0;
  return 0;
};

// Common Inner Button Surface
const InnerButton: React.FC<{
  asComponent: any;
  isDisabled?: boolean;
  isLoading?: boolean;
  isWrapped?: boolean;
  borderRadius?: any;
  width?: any;
  height?: any;
  baseStyles?: any;
  sizeStyles?: any;
  iconPad?: any;
  mainTone?: string;
  resolvedTextColor?: any;
  children?: React.ReactNode;
  borderWidth?: number;
  [x: string]: any;
}> = ({
  asComponent,
  isDisabled,
  isLoading,
  isWrapped = false,
  borderRadius,
  width,
  height,
  baseStyles,
  sizeStyles,
  iconPad,
  mainTone,
  resolvedTextColor,
  children,
  borderWidth = 0,
  ...props
}) => {
  return (
    <Element
      as={asComponent}
      disabled={Boolean(isDisabled || isLoading)}
      display={isWrapped ? 'flex' : 'inline-flex'}
      alignItems="center"
      justifyContent="center"
      borderRadius={borderRadius}
      width={width}
      height={height}
      {...baseStyles}
      {...sizeStyles}
      {...iconPad}
      // Ensure background is solid for wrapped buttons if baseStyles doesn't provide it
      backgroundColor={
        baseStyles?.backgroundColor || (isWrapped ? mainTone : undefined)
      }
      color={resolvedTextColor}
      borderWidth={isWrapped ? 0 : undefined}
      cursor={isDisabled ? 'default' : 'pointer'}
      {...props}
    >
      {children}
    </Element>
  );
};

// Common Header for Border Animations
const BorderWrapper: React.FC<{
  shape: string;
  isDisabled?: boolean;
  onClick?: any;
  shadow?: any;
  borderWidth: number;
  isAuto?: boolean;
  isFilled?: boolean;
  views?: any;
  children: React.ReactNode;
  [x: string]: any;
}> = ({
  shape,
  isDisabled,
  onClick,
  shadow,
  borderWidth,
  isAuto,
  isFilled,
  views,
  children,
  ...props
}) => (
  <Element
    as="div"
    position="relative"
    display="inline-flex"
    alignItems="center"
    justifyContent="center"
    borderRadius={ButtonShapes[shape as keyof typeof ButtonShapes]}
    cursor={isDisabled ? 'default' : 'pointer'}
    onClick={onClick}
    boxShadow={shadow}
    padding={borderWidth}
    width={isFilled ? '100%' : isAuto ? 'fit-content' : undefined}
    {...views?.container}
    {...props}
  >
    {children}
  </Element>
);

const ButtonAnchor = ({ to, isExternal, children, ...props }: LinkProps) => (
  <Element
    as="a"
    href={to}
    {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    {...props}
  >
    {children}
  </Element>
);

type ButtonViewProps = ButtonProps & {
  linkComponent?: React.ComponentType<LinkProps>;
};

// --- Variant: Standard Button ---
const StandardButton: React.FC<
  ButtonViewProps & {
    baseStyles: any;
    sizeStyles: any;
    iconPad: any;
    containerRef?: React.Ref<HTMLElement>;
    // Extra props passed from ButtonView
    mainTone?: string;
    borderMovingDuration?: number;
    borderMovingGradientColors?: string[];
    animatedStrokeAccentColor?: string;
    animatedStrokeTextColor?: string;
    resolvedTextColor?: any;
    content?: React.ReactNode;
  }
> = ({
  variant,
  animation,
  to,
  linkComponent: Link = ButtonAnchor,
  isDisabled,
  isLoading,
  isAuto,
  isFilled,
  isExternal,
  shape = 'rounded',
  shadow,
  onClick,
  views,
  baseStyles,
  sizeStyles,
  iconPad,
  containerRef,
  resolvedTextColor,
  content,
  size,
  mainTone,
  borderMovingDuration = 2,
  borderMovingGradientColors = ['#705CFF', '#FF5C97', '#FFC75C'],
  animatedStrokeAccentColor = '#705CFF',
  animatedStrokeTextColor = 'color-gray-900',
  disableMotion = false,
  interactive,
  ...props
}) => {
  const { reduced, transition } = useComponentMotion(disableMotion);
  const resolvedInteractive =
    interactive !== undefined
      ? interactive
      : !isDisabled && !isLoading && !reduced
      ? 'press'
      : undefined;
  const resolvedTransition = transition('fast');
  // --- Common Helpers ---
  const numericBorderRadius = getNumericBorderRadius(shape);

  const linkOrContent = to ? (
    <Link
      to={to}
      isExternal={isExternal}
      color="currentColor"
      textDecoration="inherit"
      _hover={{ color: 'currentColor' }}
      {...views?.link}
    >
      {content}
    </Link>
  ) : (
    content
  );

  const innerProps = {
    isDisabled,
    isLoading,
    baseStyles,
    sizeStyles,
    iconPad,
    resolvedTextColor,
    mainTone,
    children: linkOrContent,
  };

  // --- Animation: Border Moving ---
  if (animation === 'borderMoving' && borderMovingGradientColors) {
    const borderWidth = 3;
    const borderLoop = {
      from: { backgroundPosition: '0% 50%' },
      to: { backgroundPosition: '200% 50%' },
      duration: borderMovingDuration * 1000,
      ease: 'linear',
      iterations: 'infinite',
    };

    return (
      <BorderWrapper
        shape={shape}
        isDisabled={isDisabled}
        onClick={onClick}
        shadow={shadow}
        borderWidth={borderWidth as any}
        isAuto={isAuto}
        isFilled={isFilled}
        views={views}
        interactive={resolvedInteractive}
        background={`linear-gradient(90deg, ${cssVar(
          borderMovingGradientColors[0]
        )}, ${cssVar(borderMovingGradientColors[1])}, ${cssVar(
          borderMovingGradientColors[2]
        )}, ${cssVar(borderMovingGradientColors[0])})`}
        backgroundSize="200% 100%"
        loop={reduced ? undefined : borderLoop}
        {...props}
      >
        <InnerButton
          asComponent={to ? 'div' : 'button'}
          isWrapped={true}
          borderRadius={Math.max(0, numericBorderRadius - borderWidth)}
          width="100%"
          height="100%"
          {...innerProps}
        />
      </BorderWrapper>
    );
  }

  // --- Animation: Animated Stroke ---
  if (animation === 'animatedStroke') {
    // SVG stroke / CSS color need a real CSS value — wrap tokens in var(--…).
    const resolvedAccentColor = cssVar(animatedStrokeAccentColor);
    const resolvedStrokeTextColor = cssVar(animatedStrokeTextColor);
    const strokePathLength = 1000;
    const strokeKeyframes = {
      from: {
        strokeWidth: '8px',
        strokeDasharray: `0 ${strokePathLength}`,
        strokeDashoffset: -Math.round(strokePathLength * 0.63),
      },
      to: {
        strokeWidth: '3px',
        strokeDasharray: `${strokePathLength}`,
        strokeDashoffset: 0,
      },
      duration: '0.9s',
      ease: 'in',
      fill: 'forwards',
    } satisfies KeyframesConfig;

    const mergedClassName = [
      'group',
      (views?.container as any)?.className,
      (props as any)?.className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <Element
        ref={containerRef as any}
        as={to ? 'div' : 'button'}
        fontFamily="inherit"
        type={to ? undefined : 'button'}
        disabled={Boolean(!to && (isDisabled || isLoading))}
        aria-busy={isLoading ? true : undefined}
        data-loading={isLoading ? '' : undefined}
        onClick={onClick}
        position="relative"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        width={isFilled ? '100%' : isAuto ? 'fit-content' : undefined}
        borderRadius={ButtonShapes[shape as keyof typeof ButtonShapes]}
        boxShadow={shadow as any}
        interactive={resolvedInteractive}
        transition={resolvedTransition}
        cursor={isDisabled ? 'default' : 'pointer'}
        color={resolvedStrokeTextColor}
        backgroundColor="transparent"
        borderWidth={0}
        {...views?.container}
        {...props}
        className={mergedClassName}
      >
        <View
          as="svg"
          position="absolute"
          top={0}
          right={0}
          bottom={0}
          left={0}
          width="100%"
          height="100%"
          xmlns="http://www.w3.org/2000/svg"
          pointerEvents="none"
          zIndex={1}
          aria-hidden="true"
        >
          <View
            as="rect"
            x="0"
            y="0"
            height="100%"
            width="100%"
            rx={numericBorderRadius}
            ry={numericBorderRadius}
            fill="transparent"
            stroke={resolvedAccentColor}
            strokeWidth="8px"
            strokeDasharray={`0 ${strokePathLength}`}
            strokeDashoffset={-Math.round(strokePathLength * 0.63)}
            {...({ pathLength: strokePathLength } as any)}
            on={
              reduced
                ? undefined
                : {
                    groupHover: {
                      keyframes: strokeKeyframes,
                    },
                  }
            }
          />
        </View>

        <View position="relative" zIndex={0}>
          {linkOrContent}
        </View>
      </Element>
    );
  }

  // --- Animation: Border Reveal ---
  if (animation === 'borderReveal') {
    const borderWidth = 3;
    // Use the first color from gradient colors or fall back to mainTone.
    // Wrap in var(--…) so app-studio tokens render inside CSS gradient strings.
    const activeColor = cssVar(
      borderMovingGradientColors?.[0] || mainTone || '#000000'
    );

    // Sides duration
    // The default duration (2s) is too slow for a hover interaction.
    // We scale it by 0.25 to make it responsive (0.5s total).
    const effectiveDuration = borderMovingDuration * 0.75;
    const sideDuration = effectiveDuration / 4;

    // Gradients for each side (color 50%, transparent 50%)
    const topGrad = `linear-gradient(90deg, ${activeColor} 50%, transparent 50%)`;
    const rightGrad = `linear-gradient(180deg, ${activeColor} 50%, transparent 50%)`;
    const bottomGrad = `linear-gradient(270deg, ${activeColor} 50%, transparent 50%)`;
    const leftGrad = `linear-gradient(0deg, ${activeColor} 50%, transparent 50%)`;

    // Coordinates:
    // Top (L->R): 100% 0 -> 0 0
    // Right (T->B): 100% 100% -> 100% 0
    // Bottom (R->L): 0 100% -> 100% 100%
    // Left (B->T): 0 0 -> 0 100%
    const bgPosStart = `100% 0, 100% 100%, 0 100%, 0 0`;
    const bgPosEnd = `0 0, 100% 0, 100% 100%, 0 100%`;

    // Delays:
    // Enter (Forward): Top(0), Right(1), Bottom(2), Left(3)
    const delayEnter = `0s, ${sideDuration}s, ${sideDuration * 2}s, ${
      sideDuration * 2
    }s`;
    // Exit (Reverse): Top(3), Right(2), Bottom(1), Left(0)
    const delayExit = `${sideDuration * 2}s, ${
      sideDuration * 2
    }s, ${sideDuration}s, 0s`;

    // Use slightly larger gradient size to overlap with button content (avoid gaps)
    const gradientSize = borderWidth + 1;

    return (
      <Element
        ref={containerRef as any}
        as="div"
        position="relative"
        display="inline-flex"
        alignItems="center"
        justifyContent="center"
        borderRadius={ButtonShapes[shape]}
        cursor={isDisabled ? 'default' : 'pointer'}
        interactive={resolvedInteractive}
        onClick={onClick}
        boxShadow={shadow as any}
        padding={borderWidth}
        background={`
          ${topGrad} no-repeat,
          ${rightGrad} no-repeat,
          ${bottomGrad} no-repeat,
          ${leftGrad} no-repeat
        `}
        backgroundSize={`200% ${gradientSize}px, ${gradientSize}px 200%, 200% ${gradientSize}px, ${gradientSize}px 200%`}
        // Default State (Hidden)
        backgroundPosition={bgPosStart}
        transitionProperty={reduced ? 'none' : 'background-position'}
        transitionDuration={reduced ? '0s' : `${sideDuration}s`}
        transitionTimingFunction="linear"
        transitionDelay={reduced ? '0s' : delayExit}
        // Hover State (Visible)
        _hover={{
          backgroundPosition: bgPosEnd,
          transitionDelay: reduced ? '0s' : delayEnter,
        }}
        width={isFilled ? '100%' : isAuto ? 'fit-content' : undefined}
        {...views?.container}
        {...props}
      >
        <View
          as={to ? 'div' : 'button'}
          fontFamily="inherit"
          disabled={Boolean(isDisabled || isLoading)}
          display="flex"
          alignItems="center"
          justifyContent="center"
          borderRadius={Math.max(0, numericBorderRadius - borderWidth)}
          width="100%"
          height="100%"
          {...baseStyles}
          {...sizeStyles}
          {...iconPad}
          backgroundColor={baseStyles?.backgroundColor || mainTone}
          color={resolvedTextColor}
          borderWidth={0}
          cursor={isDisabled ? 'default' : 'pointer'}
        >
          {linkOrContent}
        </View>
      </Element>
    );
  }

  // --- Default: Standard Button ---
  return (
    <Element
      ref={containerRef}
      as={variant === 'link' && to ? 'div' : 'button'}
      fontFamily="inherit"
      type={variant === 'link' && to ? undefined : 'button'}
      disabled={Boolean(isDisabled || isLoading)}
      aria-busy={isLoading ? true : undefined}
      data-loading={isLoading ? '' : undefined}
      /* sizing */
      {...sizeStyles}
      {...iconPad} // Apply icon padding if needed
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      width={isFilled ? '100%' : isAuto ? 'fit-content' : undefined}
      /* visuals */
      borderRadius={ButtonShapes[shape]}
      boxShadow={shadow as any}
      cursor={isDisabled ? 'default' : 'pointer'}
      onClick={onClick}
      {...baseStyles}
      interactive={resolvedInteractive}
      transition={resolvedTransition}
      {...views?.container}
      {...props}
    >
      {linkOrContent}
    </Element>
  );
};

// --- Main Component ---
const ButtonView = React.memo(
  React.forwardRef<
    HTMLElement,
    ButtonViewProps & { themeViews?: ButtonProps['views'] }
  >(
    (
      {
        /* behaviour */
        variant = 'filled',
        size = 'md',
        shape = 'rounded',
        iconPosition = 'left',
        loaderPosition = 'left',
        backgroundColor, // Primary override for main color
        color, // Main button color (theme tokens or color palette)
        textColor, // Explicit text color
        explicitTextColor, // Instance-declared content color (set by wrapper)
        reversed = false, // Reverse colors for dark backgrounds
        isAuto = true,
        isFilled,
        isDisabled,
        isLoading,
        isIconRounded,
        isIcon,
        isHovered,
        /* content */
        icon,
        leftIcon,
        rightIcon,
        startIcon,
        endIcon,
        children,
        /* nav */
        to,
        linkComponent,
        isExternal,
        /* misc */
        shadow,
        onClick,
        views: instanceViews = {},
        themeViews,
        animation,
        loaderProps,
        config: buttonConfig,
        ariaLabel,
        disableMotion = false,
        /* effect props */
        borderMovingDuration = 2,
        borderMovingGradientColors = ['#705CFF', '#FF5C97', '#FFC75C'],
        animatedStrokeAccentColor = '#705CFF',
        animatedStrokeTextColor = 'color-gray-900',
        ...props
      },
      ref
    ) => {
      /* MAIN COLOR – an app-studio token that drives the whole palette.
       *   Priority: explicit backgroundColor → color → theme-primary.
       *   State overrides: disabled → theme-disabled, loading → theme-loading.
       *   Tokens are passed straight through to app-studio (no hex conversion). */
      const baseColorKey = (backgroundColor ??
        color ??
        'theme-primary') as string;
      const mainColorKey = isDisabled
        ? 'theme-disabled'
        : isLoading
        ? 'theme-loading'
        : baseColorKey;

      /* TEXT COLOR – instance-declared `explicitTextColor` (resolved by the
       * Button wrapper before the design-system merge) wins over a config's
       * `textColor`, which stays advisory. Falls back to color-white. */
      const textColorKey = explicitTextColor ?? textColor ?? 'color-white';

      /* variant palette */
      const { config } = useDesignSystem();
      const theme = config?.theme;
      const palette = useMemo(() => {
        const basePalette = getButtonVariants(
          mainColorKey,
          textColorKey,
          reversed,
          theme
        );

        // Merge with any variant overrides from config
        if (buttonConfig?.variants) {
          Object.keys(buttonConfig.variants).forEach((v) => {
            if (basePalette[v as Variant]) {
              basePalette[v as Variant] = deepMerge(
                basePalette[v as Variant],
                buttonConfig.variants[v]
              );
            }
          });
        }
        return basePalette;
      }, [mainColorKey, textColorKey, reversed, theme, buttonConfig?.variants]);

      // Fall back to the `filled` palette for any unrecognised variant so an
      // unknown value never renders an unstyled (no-background) button — which
      // would drop white label text onto a light surface and fail contrast.
      const variantBase = palette[variant as Variant] ?? palette.filled;
      // An explicit content color overrides the variant's auto-calculated one
      // (outline/ghost/link derive it from the main tone otherwise).
      const base = explicitTextColor
        ? { ...variantBase, color: explicitTextColor }
        : variantBase;
      const views = themeViews
        ? mergeDesignSystemViews<NonNullable<ButtonProps['views']>>(
            themeViews,
            { container: base },
            instanceViews
          )
        : instanceViews;
      const slotColor =
        themeViews && (views.container?.style?.color ?? views.container?.color);
      const finalContentColor = (slotColor ||
        base.color ||
        textColorKey) as string;

      // Render content logic safely
      const content = (
        <ButtonContent
          icon={icon}
          // `startIcon` / `endIcon` are compatibility aliases for
          // `leftIcon` / `rightIcon`; the left/right spelling wins when both
          // are provided.
          leftIcon={leftIcon ?? startIcon}
          rightIcon={rightIcon ?? endIcon}
          isLoading={isLoading}
          iconPosition={iconPosition}
          loaderPosition={loaderPosition}
          size={size}
          resolvedTextColor={finalContentColor}
          isIconRounded={isIconRounded}
          loaderProps={loaderProps}
          views={views}
          disableMotion={disableMotion}
        >
          {children}
        </ButtonContent>
      );

      // Standard variants (filled, outline, ghost, link)
      const sizeStyles = ButtonSizes[size];
      // `isIcon` marks an icon-only button: reuse the square icon padding
      // scale (the same slot `isIconRounded` uses) so the button stays compact.
      const iconPad = isIconRounded || isIcon ? IconSizes[size] : {};

      return (
        <MotionScope disableMotion={disableMotion}>
          <StandardButton
            variant={variant}
            animation={animation}
            to={to}
            linkComponent={linkComponent}
            isDisabled={isDisabled}
            isLoading={isLoading}
            isAuto={isAuto}
            isFilled={isFilled}
            isExternal={isExternal}
            shape={shape}
            shadow={shadow}
            onClick={onClick}
            views={views}
            baseStyles={base}
            sizeStyles={sizeStyles}
            iconPad={iconPad}
            resolvedTextColor={finalContentColor}
            content={content as any}
            size={size}
            mainTone={mainColorKey}
            disableMotion={disableMotion}
            borderMovingDuration={borderMovingDuration}
            borderMovingGradientColors={borderMovingGradientColors}
            animatedStrokeAccentColor={animatedStrokeAccentColor}
            animatedStrokeTextColor={animatedStrokeTextColor}
            containerRef={ref}
            {...(ariaLabel !== undefined ? { 'aria-label': ariaLabel } : {})}
            {...props}
          />
        </MotionScope>
      );
    }
  )
);

export default ButtonView;
