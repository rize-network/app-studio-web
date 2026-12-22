import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { BeforeAfterCompare } from '../BeforeAfterCompare';

// Drawn here, so nothing is loaded. Use the URLs of your own pictures.
const valley = (sky: string, sun: string, hills: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
      <rect width="640" height="360" fill="${sky}"/>
      <circle cx="450" cy="110" r="46" fill="${sun}"/>
      <path d="M0 270 L150 130 L290 250 L420 160 L640 280 V360 H0Z" fill="${hills}"/>
    </svg>`
  )}`;

const variants = [
  { id: 'dusk', label: 'Dusk', value: valley('#ff9a76', '#fff1c9', '#5c3158') },
  { id: 'night', label: 'Night', value: valley('#111b4d', '#fff', '#2b3567') },
];

export const DefaultDemo = () => {
  const [result, setResult] = useState('Nothing applied yet');
  return (
    <Vertical gap={8} width="100%" maxWidth={640}>
      <BeforeAfterCompare
        kind="image"
        alt="A valley between two hills"
        before={valley('#bfe3ff', '#ffd166', '#3f8064')}
        variants={variants}
        onApply={({ variantId }) => setResult(`Applied: ${variantId}`)}
        onKeep={() => setResult('Kept the original')}
      />
      <Text role="status">{result}</Text>
    </Vertical>
  );
};
