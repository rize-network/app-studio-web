/**
 * Select Styles
 *
 * Design system tokens for the Select component following guidelines:
 * - Typography: Inter/Geist font, specific sizes/weights
 * - Spacing: 4px grid system
 * - Colors: Neutral palette with semantic colors
 * - Rounded corners: Consistent border radius
 * - Transitions: Subtle, physics-based animations
 */

import { ViewProps } from 'app-studio';
import { Size } from './Select.type';

/**
 * Size configurations following 4px grid system
 */
export const Sizes: Record<Size, ViewProps> = {
  xs: { height: '28px', width: '28px' },
  sm: { height: '32px', width: '32px' },
  md: { height: '40px', width: '40px' },
  lg: { height: '48px', width: '48px' },
  xl: { height: '56px', width: '56px' },
};

/**
 * Icon sizes proportional to component size
 */
export const IconSizes: Record<Size, number> = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
};

/**
 * Dropdown container styles
 * - Subtle shadow for elevation
 * - Smooth border and radius
 */
export const dropdownStyles: ViewProps = {
  // width handled by JS for Portal positioning
  maxHeight: '280px',
  overflowY: 'auto',
  zIndex: 1000,
  backgroundColor: 'color-white',
  borderRadius: 12,
  borderWidth: '1px',
  borderStyle: 'solid',
  borderColor: 'color-gray-200',
  // Subtle, layered shadow for depth
  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
};

import { getPopoverMotion } from 'src/design-system/motion';

/**
 * Dropdown animation presets backed by app-studio motion tokens
 */
export const dropdownAnimation = getPopoverMotion('bottom', 5);

/**
 * Option item styles with improved touch targets
 */
export const optionStyles: ViewProps = {
  padding: '10px 12px',
  cursor: 'pointer',
  borderRadius: 8, // radius-md
  margin: '2px 4px',
  transition: 'fast',
};

/**
 * Option item state variants
 */
export const optionStateStyles = {
  default: {},
  hover: {
    backgroundColor: 'color-gray-50',
  },
  highlighted: {
    backgroundColor: 'color-gray-100',
  },
  selected: {
    backgroundColor: 'color-gray-100',
  },
  selectedHighlighted: {
    backgroundColor: 'color-gray-200',
  },
};

/**
 * Chevron icon animation (GPU-only rotate token)
 */
export const chevronAnimation = {
  open: {
    rotate: 180,
    transition: 'fast' as const,
  },
  closed: {
    rotate: 0,
    transition: 'fast' as const,
  },
};

/**
 * Multi-select chip/tag styles
 */
export const chipStyles: ViewProps = {
  padding: '4px 8px',
  borderRadius: 8, // radius-md
  backgroundColor: 'color-gray-100',
  fontSize: '12px',
  fontWeight: '500',
  color: 'color-gray-700',
  transition: 'fast',
};

/**
 * Scrollbar styles for dropdown
 */
export const scrollbarStyles = {
  scrollbarWidth: 'thin' as const,
  scrollbarColor: 'rgba(0, 0, 0, 0.15) transparent',
};
