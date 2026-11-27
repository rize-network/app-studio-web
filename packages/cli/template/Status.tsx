import React from 'react';
import { Text } from 'app-studio';

export function Status({ online }: { online: boolean }) {
  return (
    <Text color={online ? 'theme-success' : 'theme-muted'}>
      {online ? 'Online' : 'Offline'}
    </Text>
  );
}
