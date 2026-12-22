import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { ChatComposer } from '../ChatComposer';

const sources = [
  {
    id: 'page',
    label: 'On this page',
    items: [
      { id: 'title', kind: 'element', label: 'Headline', detail: 'Hero' },
      { id: 'photo', kind: 'element', label: 'Cover photo', detail: 'Hero' },
      { id: 'pricing', kind: 'element', label: 'Pricing table' },
    ],
  },
];

const labels = { mention: 'Point at something on the page (@)' };

export const ContextChatComposer = () => {
  const [sent, setSent] = useState('');
  return (
    <Vertical gap={10} width="100%" maxWidth={560}>
      <ChatComposer
        placeholder="Type @ to point at something"
        inputLabel="Message"
        contextSources={sources}
        labels={labels}
        onSubmit={(text, _files, context = []) =>
          setSent(
            [text, ...context.map((item) => item.label)]
              .filter(Boolean)
              .join(' · ')
          )
        }
      />
      <Text fontSize={13} color="theme-muted" role="status" minHeight={20}>
        {sent ? `Sent: ${sent}` : 'Pick an item, then write what to change.'}
      </Text>
    </Vertical>
  );
};
