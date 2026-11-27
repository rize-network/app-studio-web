import React from 'react';
import { AvatarStyles, Size } from './Avatar.type';

// Defines the properties for the Avatar component.
export interface AvatarProps {
  // Source URL for the avatar image.
  src?: string;
  // Optional size of the avatar, predefined in 'Size' type.
  size?: Size;
  // Text displayed when the source is empty or fails to load.
  fallback?: string;
  // Optional custom styles for the avatar, defined by 'AvatarStyles'.
  views?: AvatarStyles;
  // Optional onClick handler. Wired straight to the underlying element, so it
  // receives the mouse event; declaring no parameter is fine too.
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  children?: React.ReactNode;
}
// Extends 'AvatarProps' with additional view-related properties.
export interface AvatarViewProps extends AvatarProps {
  // Signals whether there was an error when loading the avatar image.
  imageError: boolean;
  onImageError: () => void;
}
