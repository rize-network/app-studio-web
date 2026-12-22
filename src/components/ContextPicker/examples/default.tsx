import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { ContextPicker } from '../ContextPicker';
import type { ContextItem } from '../ContextPicker.type';

const items: ContextItem[] = [
  { id: 'title', kind: 'element', label: 'Headline', detail: 'Top of page' },
  { id: 'photo', kind: 'element', label: 'Cover photo', detail: 'Top of page' },
  { id: 'prices', kind: 'element', label: 'Price table', mono: '$' },
];
const page = { id: 'page', label: 'On this page', items };

export const DefaultDemo = () => {
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState<ContextItem | null>(null);
  return (
    <Vertical gap={8} width="100%" maxWidth={320}>
      <ContextPicker
        listId="page-elements"
        sources={[page]}
        groups={[page]}
        activeIndex={active}
        onActivate={setActive}
        onSelect={setPicked}
      />
      <Text role="status">
        {picked ? `Mentioned: ${picked.label}` : 'Pick an element'}
      </Text>
    </Vertical>
  );
};
