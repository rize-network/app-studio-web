/**
 * ButtonView (React Native) – simplified RN-friendly view.
 * - Drops web-only animations (borderMoving / animatedStroke / borderReveal) and
 *   gracefully falls back to the default Standard button.
 * - Uses app-studio's <Element/> (renders a Pressable when onPress is set).
 * - Preserves the public API surface of the web ButtonView.
 */

import React, { useMemo } from 'react';
import { Element, Horizontal, Vertical, View, Text } from 'app-studio';
import { Linking } from 'react-native';
import type { LinkProps } from '../../Link/Link/Link.props';
import { Loader } from '../../Loader/Loader';
import { ButtonProps } from './Button.props';
import {
  ButtonSizes,
  ButtonShapes,
  IconSizes,
  getButtonVariants,
} from './Button.style';
import {
  useDesignSystem,
  deepMerge,
  mergeDesignSystemViews,
} from 'src/design-system/theme';
import { useComponentMotion } from 'src/design-system/motion';
import { Shape, Size, Variant } from './Button.type';

// --- Helper: Button Content ---
const ButtonContent: React.FC<{
  children: React.ReactNode;
  icon?: React.ReactNode;
  isLoading?: boolean;
  iconPosition?: string;
  loaderPosition?: string;
  size?: Size;
  resolvedTextColor: string;
  isIconRounded?: boolean;
  views?: any;
}> = React.memo(
  ({
    children,
    icon,
    isLoading,
    iconPosition = 'left',
    loaderPosition = 'left',
    size = 'md',
    resolvedTextColor,
    views,
  }) => {
    const Wrapper = ['left', 'right'].includes(iconPosition)
      ? Horizontal
      : Vertical;
    const sizeStyles = ButtonSizes[size];

    // On native, `color` does NOT cascade into an icon's SVG the way it does on
    // web — an icon whose color is `currentColor` would fall back to a dark
    // default and vanish on a coloured button. Inject the button's text color
    // into the icon unless it already specifies one.
    const tintedIcon = React.isValidElement(icon)
      ? React.cloneElement(icon as any, {
          color: (icon as any).props?.color ?? resolvedTextColor,
        })
      : icon;

    return (
      <Wrapper
        gap={8}
        alignItems="center"
        justifyContent="center"
        fontSize={sizeStyles.fontSize}
        fontWeight={sizeStyles.fontWeight}
        lineHeight={sizeStyles.lineHeight}
        letterSpacing={sizeStyles.letterSpacing}
        color={resolvedTextColor}
        {...views?.content}
      >
        {isLoading && loaderPosition === 'left' && (
          <Loader
            size={size === 'xs' || size === 'sm' ? 'sm' : 'md'}
            color={resolvedTextColor}
            {...views?.loader}
          />
        )}

        {icon && ['left', 'top'].includes(iconPosition) && !isLoading && (
          <View color={resolvedTextColor} {...views?.icon}>
            {tintedIcon}
          </View>
        )}

        {React.Children.map(children, (child) =>
          typeof child === 'string' || typeof child === 'number' ? (
            <Text color={resolvedTextColor}>{child}</Text>
          ) : (
            child
          )
        )}

        {icon && ['right', 'bottom'].includes(iconPosition) && !isLoading && (
          <View color={resolvedTextColor} {...views?.icon}>
            {tintedIcon}
          </View>
        )}

        {isLoading && loaderPosition === 'right' && (
          <Loader
            size={size === 'xs' || size === 'sm' ? 'sm' : 'md'}
            color={resolvedTextColor}
            {...views?.loader}
          />
        )}
      </Wrapper>
    );
  }
);

const noopPress = () => {};

// --- Main Component ---
function NativeLink({
  to,
  href,
  isExternal,
  onPress,
  children,
  ...props
}: LinkProps) {
  const url = href ?? (isExternal ? to : undefined);
  return (
    <Horizontal
      accessibilityRole="link"
      onPress={
        url
          ? () => {
              void Linking.openURL(url).catch(() => {});
            }
          : onPress
      }
      {...props}
    >
      {children}
    </Horizontal>
  );
}

const ButtonView = React.memo(
  React.forwardRef<
    any,
    ButtonProps & {
      linkComponent?: React.ComponentType<LinkProps>;
      themeViews?: ButtonProps['views'];
    }
  >(
    (
      {
        variant = 'filled',
        size = 'md',
        shape = 'rounded',
        iconPosition = 'left',
        loaderPosition = 'left',
        backgroundColor,
        color,
        textColor,
        explicitTextColor,
        reversed = false,
        isAuto = true,
        isFilled,
        isDisabled,
        isLoading,
        disabled,
        isIconRounded,
        icon,
        children,
        to,
        isExternal,
        linkComponent: Link = NativeLink,
        shadow,
        onClick,
        ariaLabel,
        accessibilityState,
        views: instanceViews = {},
        themeViews,
        config: buttonConfig,
        disableMotion = false,
        interactive,
        ...props
      },
      ref
    ) => {
      const { reduced } = useComponentMotion(disableMotion);
      const baseColorKey = (backgroundColor ??
        color ??
        'theme-primary') as string;
      const mainColorKey = isDisabled
        ? 'theme-disabled'
        : isLoading
        ? 'theme-loading'
        : baseColorKey;
      // Mirrors Button.view.tsx: instance-declared `explicitTextColor`
      // (resolved by the Button wrapper) wins over a config's `textColor`.
      const textColorKey = explicitTextColor ?? textColor ?? 'color-white';

      const { config } = useDesignSystem();
      const theme = config?.theme;
      const palette = useMemo(() => {
        const basePalette = getButtonVariants(
          mainColorKey,
          textColorKey,
          reversed,
          theme
        );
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

      const variantBase = palette[variant as Variant] ?? palette.filled;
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

      const content = (
        <ButtonContent
          icon={icon}
          isLoading={isLoading}
          iconPosition={iconPosition}
          loaderPosition={loaderPosition}
          size={size}
          resolvedTextColor={finalContentColor}
          isIconRounded={isIconRounded}
          views={views}
        >
          {children}
        </ButtonContent>
      );

      const sizeStyles = ButtonSizes[size as Size];
      const iconPad = isIconRounded ? IconSizes[size as Size] : {};

      const linkOrContent = to ? (
        <Link
          to={to}
          isExternal={isExternal}
          color={finalContentColor}
          {...views?.link}
        >
          {content}
        </Link>
      ) : (
        content
      );

      const pressDisabled = Boolean(
        isDisabled || isLoading || disabled || accessibilityState?.disabled
      );
      const activate = pressDisabled ? undefined : onClick;
      const resolvedInteractive =
        interactive !== undefined
          ? interactive
          : !pressDisabled && !reduced
          ? 'press'
          : undefined;

      return (
        <Element
          ref={ref}
          {...sizeStyles}
          {...iconPad}
          flexDirection="row"
          alignItems="center"
          justifyContent="center"
          alignSelf={isFilled ? 'stretch' : isAuto ? 'flex-start' : undefined}
          borderRadius={ButtonShapes[shape as Shape]}
          opacity={isDisabled ? 0.6 : 1}
          onPress={activate ?? (to ? undefined : noopPress)}
          disabled={to ? disabled : pressDisabled}
          accessibilityRole={to ? undefined : 'button'}
          accessibilityLabel={to ? undefined : ariaLabel}
          accessibilityState={
            to
              ? accessibilityState
              : {
                  ...accessibilityState,
                  disabled: pressDisabled,
                  busy: Boolean(isLoading) || accessibilityState?.busy,
                }
          }
          {...base}
          interactive={resolvedInteractive}
          {...views?.container}
          {...props}
        >
          {linkOrContent}
        </Element>
      );
    }
  )
);

export default ButtonView;
