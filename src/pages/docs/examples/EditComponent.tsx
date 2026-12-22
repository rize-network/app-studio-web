import React, { useState } from 'react';
import { EditComponent } from 'src/components/EditComponent/EditComponent';
import { Text, Vertical } from 'app-studio';

export function EditComponentExample() {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [last, setLast] = useState('');
  return (
    <Vertical gap={16}>
      <button type="button" onClick={(event) => setTarget(event.currentTarget)}>
        Select this element to edit it
      </button>
      {last ? <Text role="status">Last action: {last}</Text> : null}
      <EditComponent
        targetElement={target}
        label="Edit the selection"
        items={[
          { id: 'rewrite', label: 'Rewrite', actionOnly: true },
          { id: 'shorten', label: 'Shorten', actionOnly: true },
          { id: 'style', label: 'Style' },
        ]}
        onToolAction={setLast}
        renderPanel={() => <Text>Style options go here.</Text>}
        onClose={() => setTarget(null)}
      />
    </Vertical>
  );
}
