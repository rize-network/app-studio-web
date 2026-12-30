import type React from 'react';

export interface PasswordToggleProps {
  isVisible: boolean;
  isDisabled?: boolean;
  iconSize: number;
  visibleIcon?: React.ReactNode;
  hiddenIcon?: React.ReactNode;
  showPasswordLabel: string;
  hidePasswordLabel: string;
  onToggle: () => void;
}
