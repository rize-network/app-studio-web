import React, { useState } from 'react';
import { Text, Vertical, View } from 'app-studio';
import { Button } from '../../Button/Button';
import { RegionMaskSelector } from '../RegionMaskSelector';
import type { RegionSelection } from '../RegionMaskSelector';

const poster = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <path fill="#ffd9a0" d="M0 0H640V400H0Z"/><circle cx="320" cy="150" r="100" fill="#e4572e"/>
  </svg>`
)}`;

export const MaskDemo = () => {
  const [selection, setSelection] = useState<RegionSelection | null>(null);
  const [mask, setMask] = useState('');
  return (
    <Vertical gap={12} width="100%" maxWidth={420}>
      <RegionMaskSelector
        src={poster}
        alt="A poster with a red circle"
        tools={['brush', 'lasso']}
        onChange={(next) => {
          setSelection(next);
          setMask('');
        }}
        labels={{ canvas: 'Paint over the circle' }}
      />
      <Button
        isDisabled={!selection}
        onClick={() => selection && setMask(selection.toMask())}
      >
        Make the mask
      </Button>
      {mask ? <View as="img" src={mask} alt="The mask" width="100%" /> : null}
      <Text>{mask ? 'White is the part to change.' : 'No mask yet.'}</Text>
    </Vertical>
  );
};
