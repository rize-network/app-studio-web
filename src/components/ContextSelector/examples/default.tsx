import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import type { ContextItem } from '../../ContextPicker';
import { ContextSelector } from '../ContextSelector';
import { entityProps } from '../ContextSelector.utils';

export const DefaultDemo = () => {
  const [ids, setIds] = useState<string[]>([]);
  const [items, setItems] = useState<ContextItem[]>([]);
  return (
    <Vertical gap={10} width="100%" maxWidth={420}>
      <ContextSelector
        value={ids}
        onChange={(nextIds: string[], nextItems: ContextItem[]) => {
          setIds(nextIds);
          setItems(nextItems);
        }}
        padding={20}
        borderRadius={12}
        backgroundColor="color-gray-900"
        color="color-white"
      >
        <Vertical gap={14}>
          <Text
            fontSize={22}
            fontWeight="700"
            {...entityProps({ id: 'title', label: 'Headline' })}
          >
            Slow mornings
          </Text>
          <Text {...entityProps({ id: 'intro', label: 'Introduction' })}>
            Coffee roasted every Tuesday, at your door by Friday.
          </Text>
        </Vertical>
      </ContextSelector>
      <Text role="status">
        {items.length
          ? `Selected: ${items.map((item) => item.label).join(', ')}`
          : 'Click a text. Shift and click to add the other.'}
      </Text>
    </Vertical>
  );
};
