import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import type { ContextRange } from '../../ContextPicker';
import { MediaRangeSelector } from '../MediaRangeSelector';

// Twelve seconds of a quiet hum, so nothing is loaded. Use the URL of your file.
const HUM =
  'data:audio/wav;base64,UklGRq67AABXQVZFZm10IBAAAAABAAEAoA8AAKAPAAABAAgAanVuawIAAAAAAGRhdGGAuwAA' +
  'gIeNkpeZmpmXko2HgHlzbmlnZmdpbnN5'.repeat(2000);
const peaks = Array.from({ length: 120 }, (_, i) =>
  Math.abs(Math.sin(i / 9) * Math.cos(i * 1.7))
);

export const DefaultDemo = () => {
  const [range, setRange] = useState<ContextRange | null>({ start: 4, end: 7 });
  return (
    <Vertical gap={8} width="100%" maxWidth={560}>
      <MediaRangeSelector
        src={HUM}
        peaks={peaks}
        duration={12}
        value={range}
        onChange={setRange}
      />
      <Text role="status">
        {range
          ? `Cut from ${range.start.toFixed(1)} s to ${range.end.toFixed(1)} s`
          : 'Drag on the waveform to pick a passage'}
      </Text>
    </Vertical>
  );
};
