import type React from 'react';
import type { ViewProps } from 'app-studio';

export type DisclosureVariant = 'default' | 'subtle' | 'ghost' | 'bordered';
export type DisclosureChevronPosition = 'left' | 'right';

export interface DisclosureProps extends Omit<ViewProps, 'children' | 'title'> {
  trigger: React.ReactNode;
  children: React.ReactNode;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  variant?: DisclosureVariant;
  chevronPosition?: DisclosureChevronPosition;
  meta?: React.ReactNode;
  ariaLabel?: string;
  /** Keep collapsed content mounted in the DOM (hidden from Tab order and AT). Default: `true`. */
  keepMounted?: boolean;
  disableMotion?: boolean;
  views?: {
    container?: ViewProps;
    trigger?: ViewProps;
    chevron?: ViewProps;
    panel?: ViewProps;
    content?: ViewProps;
  };
}
