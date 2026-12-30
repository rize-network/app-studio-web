import React from 'react';
import { MediaLightboxView } from './MediaLightbox/MediaLightbox.view';
import type { MediaLightboxProps } from './MediaLightbox/MediaLightbox.props';

export const MediaLightbox: React.FC<MediaLightboxProps> = (props) => (
  <MediaLightboxView {...props} />
);

export type {
  MediaLightboxItem,
  MediaLightboxLabels,
  MediaLightboxProps,
} from './MediaLightbox/MediaLightbox.props';
