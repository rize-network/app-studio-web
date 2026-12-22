import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { Button } from '../../Button/Button';
import { ContextSelector } from '../ContextSelector';
import { entityProps } from '../ContextSelector.utils';

export const PickingDemo = () => {
  const [picking, setPicking] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [bags, setBags] = useState(0);
  return (
    <Vertical gap={12} width="100%" maxWidth={420}>
      <Button
        variant="outline"
        aria-pressed={picking}
        onClick={() => setPicking(!picking)}
      >
        {picking ? 'Stop pointing' : 'Point at an element'}
      </Button>
      <ContextSelector
        value={ids}
        onChange={setIds}
        picking={picking}
        onPickingChange={setPicking}
        padding={20}
        backgroundColor="color-gray-100"
      >
        <Button
          onClick={() => setBags(bags + 1)}
          {...entityProps({ id: 'order', label: 'Order button' })}
        >
          Add a bag of coffee
        </Button>
      </ContextSelector>
      <Text role="status">
        {bags} in the basket, {ids.length} selected
      </Text>
    </Vertical>
  );
};
