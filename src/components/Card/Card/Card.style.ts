import { ViewProps } from 'app-studio';
import { CardStyles, Shape, Size, Variant } from './Card.type';
// Defines a mapping of various card sizes (small, medium, large) to their respective padding styles.
export const CardSizes: Record<Size, ViewProps> = {
  sm: {
    padding: '12px',
  },
  md: {
    padding: '16px',
  },
  lg: {
    padding: '24px',
  },
};
// Defines a mapping of various card shapes (square, rounded, pill) to their respective border-radius values.
export const CardShapes: Record<Shape, number | string> = {
  square: 0,
  rounded: '8px',
  pill: '24px',
};
// Generates a set of card style variants (default, outlined, elevated) dynamically, adapting their appearance based on the current theme mode.
export const getCardVariants = (
  themeMode: string
): Record<Variant, ViewProps> => {
  const isDark = themeMode === 'dark';
  return {
    default: {
      backgroundColor: 'color-white',
      border: 'none',
      transition: 'fast',
    },
    outlined: {
      backgroundColor: 'color-white',
      borderWidth: '1px',
      borderStyle: 'solid',
      borderColor: 'color-gray-200',
      transition: 'fast',
      _hover: {
        borderColor: 'color-gray-300',
      },
    },
    elevated: {
      backgroundColor: 'color-white',
      boxShadow: isDark
        ? '0px 1px 3px rgba(0, 0, 0, 0.35), 0px 1px 2px rgba(0, 0, 0, 0.3)'
        : '0px 1px 3px rgba(0, 0, 0, 0.08), 0px 1px 2px rgba(0, 0, 0, 0.06)',
      border: 'none',
      transition: 'fast',
    },
  };
};
// Provides default styles for the primary card container and its distinct sections (header, content, footer), adjusting colors and borders based on the active theme.
export const getDefaultCardStyles = (theme: any): CardStyles => {
  const isDark = theme.themeMode === 'dark';
  void isDark;
  return {
    container: {
      backgroundColor: 'color-white',
      color: 'color-gray-900',
      borderRadius: '8px',
      overflow: 'hidden',
      transition: 'fast',
    },
    header: {
      padding: '16px',
      borderBottom: '1px solid',
      borderColor: 'color-gray-100',
      color: 'theme-primary',
      fontWeight: 600,
      fontSize: 14,
    },
    content: {
      padding: '16px',
      color: 'color-gray-600',
      fontSize: 12,
      lineHeight: '18px',
    },
    footer: {
      padding: '16px',
      borderTop: '1px solid',
      borderColor: 'color-gray-100',
      justifyContent: 'flex-end',
      gap: 8,
    },
  };
};
