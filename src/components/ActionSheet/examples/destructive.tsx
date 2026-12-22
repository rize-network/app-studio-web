import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { Button } from '../../Button/Button';
import { DeleteIcon, DownloadIcon, ShareIcon } from '../../Icon/Icon';
import { ActionSheet } from '../ActionSheet';

export const DestructiveDemo = () => {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState('No action yet');
  return (
    <Vertical gap={12} width="100%" maxWidth={320}>
      <Button onClick={() => setOpen(true)}>Photo options</Button>
      <Text role="status">{result}</Text>
      <ActionSheet
        isOpen={open}
        onOpenChange={setOpen}
        title="beach-2026.jpg"
        description="2.4 MB, added yesterday"
        showCancel
        cancelLabel="Close"
        items={[
          {
            label: 'Copy the link',
            icon: <ShareIcon widthHeight={18} />,
            onPress: () => setResult('Link copied'),
          },
          {
            label: 'Download',
            icon: <DownloadIcon widthHeight={18} />,
            onPress: () => setResult('Photo downloaded'),
          },
          { divider: true },
          {
            label: 'Delete the photo',
            icon: <DeleteIcon widthHeight={18} color="color-red-600" />,
            destructive: true,
            onPress: () => setResult('Photo deleted'),
          },
        ]}
      />
    </Vertical>
  );
};
