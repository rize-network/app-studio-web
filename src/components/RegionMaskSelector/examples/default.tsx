import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { RegionMaskSelector } from '../RegionMaskSelector';
import type { RegionSelection } from '../RegionMaskSelector';

// Drawn here, so nothing is loaded. Use the URL of your own picture.
const room = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <path fill="#f3e3d0" d="M0 0H640V270H0Z"/><path fill="#b98b64" d="M0 270H640V400H0Z"/>
    <path fill="#9ecbe8" d="M70 40H230V170H70Z"/><path fill="#3f6f73" d="M290 170H590V295H290Z"/>
  </svg>`
)}`;

const percent = (share: number) => `${Math.round(share * 100)}%`;

export const DefaultDemo = () => {
  const [selection, setSelection] = useState<RegionSelection | null>(null);
  const region = selection?.region;
  return (
    <Vertical gap={8} width="100%" maxWidth={560}>
      <RegionMaskSelector
        src={room}
        alt="A living room with a window and a green sofa"
        onChange={setSelection}
      />
      <Text role="status">
        {region
          ? `Selected ${percent(region.width)} by ${percent(region.height)}`
          : 'Draw around the sofa'}
      </Text>
    </Vertical>
  );
};
