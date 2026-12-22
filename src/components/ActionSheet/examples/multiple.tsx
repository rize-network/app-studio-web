import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { Button } from '../../Button/Button';
import { ActionSheet } from '../ActionSheet';

const days = [
  { value: 'Monday', label: 'Monday' },
  { value: 'Wednesday', label: 'Wednesday' },
  { value: 'Friday', label: 'Friday' },
  { value: 'Sunday', label: 'Sunday', disabled: true },
];

export const MultipleDemo = () => {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<string[]>(['Monday']);
  return (
    <Vertical gap={12} width="100%" maxWidth={320}>
      <Button onClick={() => setOpen(true)}>Delivery days</Button>
      <Text role="status">
        {chosen.length ? chosen.join(', ') : 'No delivery'}
      </Text>
      <ActionSheet
        isOpen={open}
        onOpenChange={setOpen}
        title="Delivery days"
        description="There is no delivery on Sunday."
        isMulti
        items={days}
        value={chosen}
        onChange={(value) => setChosen(value as string[])}
        showCancel
        cancelLabel="Done"
      />
    </Vertical>
  );
};
