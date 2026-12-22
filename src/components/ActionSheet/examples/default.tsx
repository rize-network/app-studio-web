import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { Button } from '../../Button/Button';
import { ActionSheet } from '../ActionSheet';

const orders = [
  { value: 'recent', label: 'Most recent', description: 'Newest at the top' },
  { value: 'name', label: 'Name', description: 'From A to Z' },
  { value: 'size', label: 'Size', description: 'Largest at the top' },
];

export const DefaultDemo = () => {
  const [open, setOpen] = useState(false);
  const [order, setOrder] = useState('recent');
  return (
    <Vertical gap={12} width="100%" maxWidth={320}>
      <Button onClick={() => setOpen(true)}>Sort files</Button>
      <Text role="status">
        Sorted by: {orders.find((entry) => entry.value === order)?.label}
      </Text>
      <ActionSheet
        isOpen={open}
        onOpenChange={setOpen}
        title="Sort files by"
        items={orders}
        value={order}
        onSelect={setOrder}
      />
    </Vertical>
  );
};
