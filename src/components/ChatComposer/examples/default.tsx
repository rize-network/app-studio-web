import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { ChatComposer } from '../ChatComposer';

export const DefaultChatComposer = () => {
  const [sent, setSent] = useState('');
  return (
    <Vertical gap={10} width="100%" maxWidth={560}>
      <ChatComposer
        placeholder="Ask for a change to this page"
        inputLabel="Message"
        submitOnEnter
        onSubmit={(text) => setSent(text)}
      />
      <Text fontSize={13} color="theme-muted" role="status" minHeight={20}>
        {sent ? `Sent: ${sent}` : 'Press Enter to send.'}
      </Text>
    </Vertical>
  );
};
