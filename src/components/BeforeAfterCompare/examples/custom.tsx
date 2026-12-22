import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { BeforeAfterCompare } from '../BeforeAfterCompare';

type Offer = { name: string; price: string; color: string };
const current = { name: 'Team', price: '$24', color: 'color-gray-200' };
const proposal = { name: 'Studio', price: '$19', color: 'color-green-200' };

export const CustomDemo = () => {
  const [offer, setOffer] = useState<Offer>(current);
  return (
    <Vertical gap={8} width="100%" maxWidth={560}>
      <BeforeAfterCompare
        kind="custom"
        before={current}
        variants={[{ id: 'studio', label: 'Studio', value: proposal }]}
        render={(value, side) => {
          const { name, price, color } = value as Offer;
          return (
            <Vertical key={side} gap={4} padding={20} backgroundColor={color}>
              <Text fontWeight="700">{name}</Text>
              <Text>{price} per month</Text>
            </Vertical>
          );
        }}
        onApply={() => setOffer(proposal)}
        onKeep={() => setOffer(current)}
        labels={{ split: 'Side by side' }}
      />
      <Text role="status">Published offer: {offer.name}</Text>
    </Vertical>
  );
};
