import type React from 'react';
import type { ViewProps } from 'app-studio';

export interface MediaLightboxItem {
  id: string;
  src: string;
  type?: 'image' | 'video' | 'audio';
  alt?: string;
  title?: string;
  caption?: string;
  poster?: string;
  thumbnail?: string;
}

export interface MediaLightboxLabels {
  dialog?: string;
  close?: string;
  previous?: string;
  next?: string;
  counter?: (index: number, total: number) => string;
  thumbnails?: string;
}

export interface MediaLightboxProps extends Omit<ViewProps, 'children'> {
  isOpen: boolean;
  items: MediaLightboxItem[];
  activeIndex?: number;
  defaultIndex?: number;
  onIndexChange?: (index: number) => void;
  onClose: () => void;
  loop?: boolean;
  closeOnBackdropClick?: boolean;
  showThumbnails?: boolean;
  renderMedia?: (item: MediaLightboxItem, index: number) => React.ReactNode;
  renderActions?: (item: MediaLightboxItem, index: number) => React.ReactNode;
  labels?: MediaLightboxLabels;
  disableMotion?: boolean;
  views?: {
    backdrop?: ViewProps;
    header?: ViewProps;
    stage?: ViewProps;
    footer?: ViewProps;
  };
}
