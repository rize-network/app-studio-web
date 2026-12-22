import React from 'react';
import { ShareButton } from '../ShareButton';

export const DefaultShareButton = () => (
  <ShareButton
    label="Share this page"
    shareData={{
      title: 'App Studio',
      text: 'Have a look at the App Studio components.',
      url: 'https://appstudio.example.com',
    }}
    onUnsupported={() => alert('This browser has no native sharing.')}
  />
);
