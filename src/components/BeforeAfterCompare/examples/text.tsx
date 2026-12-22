import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { BeforeAfterCompare } from '../BeforeAfterCompare';

// The same ids on both sides: a block is compared with its own new version.
const before = [
  { id: 'title', label: 'Title', text: 'Our new opening hours' },
  { id: 'body', label: 'Text', text: 'We are open from 9 to 5 on weekdays.' },
];
const shorter = [
  { id: 'title', text: 'New opening hours' },
  { id: 'body', text: 'Open on weekdays, 9 to 5.' },
];

export const TextDemo = () => {
  const [page, setPage] = useState(before);
  return (
    <Vertical gap={16} width="100%" maxWidth={560}>
      <BeforeAfterCompare
        kind="text"
        before={before}
        variants={[{ id: 'shorter', label: 'Shorter', value: shorter }]}
        onApply={({ acceptedBlocks = [] }) =>
          setPage(
            before.map((block) => {
              const next = shorter.find((entry) => entry.id === block.id);
              return next && acceptedBlocks.includes(block.id)
                ? { ...block, text: next.text }
                : block;
            })
          )
        }
        onKeep={() => setPage(before)}
      />
      <Text role="status">
        On the page: {page.map((block) => block.text).join(' / ')}
      </Text>
    </Vertical>
  );
};
