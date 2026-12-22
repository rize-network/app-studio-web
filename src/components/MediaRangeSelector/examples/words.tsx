import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import type { ContextRange } from '../../ContextPicker';
import { MediaRangeSelector } from '../MediaRangeSelector';
import { wordsInRange } from '../MediaRangeSelector.utils';

const HUM =
  'data:audio/wav;base64,UklGRq67AABXQVZFZm10IBAAAAABAAEAoA8AAKAPAAABAAgAanVuawIAAAAAAGRhdGGAuwAA' +
  'gIeNkpeZmpmXko2HgHlzbmlnZmdpbnN5'.repeat(2000);
const peaks = Array.from({ length: 96 }, (_, i) => Math.abs(Math.sin(i / 3)));
// One word per second here. A speech-to-text service gives the real times.
const words = 'We moved the launch to Friday so the team can rest'
  .split(' ')
  .map((text, i) => ({ text, start: i, end: i + 0.9 }));

export const WordsDemo = () => {
  const [range, setRange] = useState<ContextRange | null>(null);
  const quote = range ? wordsInRange(words, range) : [];
  return (
    <Vertical gap={8} width="100%" maxWidth={560}>
      <MediaRangeSelector
        src={HUM}
        peaks={peaks}
        duration={12}
        words={words}
        segments={[{ start: 0, end: 10.9 }]}
        value={range}
        onChange={setRange}
        labels={{ words: 'Transcript' }}
      />
      <Text role="status">
        {quote.length
          ? `Quote: ${quote.map((word) => word.text).join(' ')}`
          : 'Click a word, then Shift and click another'}
      </Text>
    </Vertical>
  );
};
