import { INTERACTIVE_PROPERTIES } from 'src/design-system/motion';
import React, { useMemo } from 'react';
import { View, useTheme } from 'app-studio';
import { Vertical } from 'app-studio';
import {
  CardProps,
  CardHeaderProps,
  CardContentProps,
  CardFooterProps,
} from './Card.props';
import {
  CardShapes,
  CardSizes,
  getCardVariants,
  getDefaultCardStyles,
} from './Card.style';
import { CardContext, useCardContext } from './Card.context';
import { mergeDesignSystemViews } from 'src/design-system/theme';
import { useComponentMotion } from 'src/design-system/motion';
// Defines the `CardHeader` functional component, responsible for rendering the header section of the Card.
export const CardHeader: React.FC<CardHeaderProps> = ({
  children,
  views,
  style,
  themeMode: elementMode,
  ...props
}) => {
  // Initializes `theme` using the `useTheme` hook to access the current theme context for styling.
  const theme = useTheme();
  // Extracts `contextStyles` from the `CardContext` using `useCardContext` to apply context-specific styles.
  const { styles: contextStyles } = useCardContext();
  // Retrieves default header styles based on the current theme.
  const defaultStyles = getDefaultCardStyles(theme).header;
  // Combines default styles, context styles, and component props to create the final set of properties for the `CardHeader`.
  const mergedProps = {
    ...defaultStyles,
    ...contextStyles?.header,
    ...views,
    ...props,
    style: {
      ...defaultStyles?.style,
      ...contextStyles?.header?.style,
      ...views?.style,
      ...style,
    },
  };
  return (
    <Vertical gap={8} {...mergedProps}>
      {children}
    </Vertical>
  );
};
export const CardContent: React.FC<CardContentProps> = ({
  children,
  views,
  style,
  themeMode: elementMode,
  ...props
}) => {
  const theme = useTheme();
  const { styles: contextStyles } = useCardContext();
  const defaultStyles = getDefaultCardStyles(theme).content;
  const mergedProps = {
    ...defaultStyles,
    ...contextStyles?.content,
    ...views,
    ...props,
    style: {
      ...defaultStyles?.style,
      ...contextStyles?.content?.style,
      ...views?.style,
      ...style,
    },
  };
  return (
    <Vertical gap={12} {...mergedProps}>
      {children}
    </Vertical>
  );
};
export const CardFooter: React.FC<CardFooterProps> = ({
  children,
  views,
  style,
  themeMode: elementMode,
  ...props
}) => {
  const theme = useTheme();
  const { styles: contextStyles } = useCardContext();
  const defaultStyles = getDefaultCardStyles(theme).footer;
  const mergedProps = {
    ...defaultStyles,
    ...contextStyles?.footer,
    ...views,
    ...props,
    style: {
      ...defaultStyles?.style,
      ...contextStyles?.footer?.style,
      ...views?.style,
      ...style,
    },
  };
  return (
    <Vertical gap={8} {...mergedProps}>
      {children}
    </Vertical>
  );
};
export const CardView: React.FC<
  CardProps & { themeViews?: CardProps['views'] }
> = ({
  variant = 'default',
  size = 'md',
  shape = 'rounded',
  children,
  header,
  footer,
  isFullWidth = false,
  isClickable,
  disableMotion = false,
  interactive,
  views,
  themeViews,
  style,
  themeMode: elementMode,
  config,
  ...props
}) => {
  const theme = useTheme();
  const { reduced, transition } = useComponentMotion(disableMotion);
  const defaultStyles = getDefaultCardStyles(theme);
  const variantStyles = getCardVariants(elementMode || theme.themeMode)[
    variant
  ];
  const sizePadding = CardSizes[size]?.padding || '16px';
  const clickable = Boolean(
    isClickable ||
      props.onClick !== undefined ||
      (props as any).onPress !== undefined
  );
  const resolvedInteractive =
    interactive !== undefined
      ? reduced
        ? undefined
        : interactive
      : clickable && !reduced
      ? 'lift'
      : undefined;
  const contextValue = useMemo(() => {
    const base = {
      container: {
        ...defaultStyles.container,
        borderRadius: CardShapes[shape],
      },
      header: { ...defaultStyles.header, padding: sizePadding },
      content: { ...defaultStyles.content, padding: sizePadding },
      footer: { ...defaultStyles.footer, padding: sizePadding },
    };
    if (themeViews) {
      // Every variant shares the same surface fallback in base.container.
      const { backgroundColor, border, ...decoration } = variantStyles ?? {};
      const container =
        border === 'none' ? { ...decoration, borderWidth: 0 } : decoration;
      return {
        styles: mergeDesignSystemViews(base, themeViews, { container }, views),
      };
    }
    return {
      styles: {
        container: { ...base.container, ...views?.container },
        header: { ...base.header, ...views?.header },
        content: { ...base.content, ...views?.content },
        footer: { ...base.footer, ...views?.footer },
      },
    };
  }, [defaultStyles, shape, sizePadding, themeViews, variantStyles, views]);
  const hasExplicitStructure = React.Children.toArray(children).some(
    (child) =>
      React.isValidElement(child) &&
      (child.type === CardHeader ||
        child.type === CardContent ||
        child.type === CardFooter)
  );
  const mergedRootProps = {
    width: isFullWidth ? '100%' : 'auto',
    overflow: 'hidden',
    ...(clickable ? { cursor: 'pointer' as const } : {}),
    ...(!themeViews && variantStyles),
    ...contextValue.styles.container,
    transition: transition('fast'),
    ...(resolvedInteractive !== undefined
      ? { interactive: resolvedInteractive }
      : {}),
    ...props,
    style: {
      ...(resolvedInteractive
        ? { transitionProperty: INTERACTIVE_PROPERTIES }
        : {}),
      ...contextValue.styles.container?.style,
      ...style,
    },
  };
  return (
    <CardContext.Provider value={contextValue}>
      <View {...mergedRootProps}>
        {hasExplicitStructure ? (
          children
        ) : (
          <Vertical width="100%">
            {header && <CardHeader>{header}</CardHeader>}
            <CardContent>{children}</CardContent>
            {footer && <CardFooter>{footer}</CardFooter>}
          </Vertical>
        )}
      </View>
    </CardContext.Provider>
  );
};
