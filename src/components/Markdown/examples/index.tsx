import React, { useState } from 'react';
import { Text, Vertical } from 'app-studio';
import { BlockEditor } from '../../BlockEditor/BlockEditor';
import { Button } from '../../Button/Button';
import {
  sampleDocument,
  simulatedGenerate,
  simulatedUpload,
} from '../../BlockEditor/examples';
import { Markdown } from '../Markdown';

const typingDocument =
  '### The answer\n\nSome **rich** text with accents (é, œ) and a joined emoji 👨‍👩‍👧‍👦.\n\n- Read the answer\n- Play it again\n\n```ts\nconst ready = true;\n```';

function TypingDemo() {
  const [run, setRun] = useState(0);
  const [completedRun, setCompletedRun] = useState(-1);
  return (
    <Vertical gap={12} role="region" aria-label="Typing">
      <Text as="h2" fontSize={20} fontWeight="700" margin={0}>
        Typing
      </Text>
      <Button onClick={() => setRun((previous) => previous + 1)}>
        Play it again
      </Button>
      <Text role="status" aria-live="polite">
        {completedRun === run ? 'Finished.' : 'Typing…'}
      </Text>
      <Markdown
        key={run}
        label="Typed answer"
        value={typingDocument}
        typing
        onTypingComplete={() =>
          setCompletedRun((previous) => Math.max(previous, run))
        }
      />
    </Vertical>
  );
}

export function MarkdownExamples() {
  const [value, setValue] = useState(
    sampleDocument +
      '\n\n**Bold**, *italic*, <u>underlined</u>, ~~struck~~, `code` and [a link](https://example.com).\n\nAccents and emoji are kept: é, œ, 👨‍👩‍👧‍👦, ❤️‍🔥.'
  );
  const [link, setLink] = useState('');
  return (
    <Vertical gap={24}>
      <TypingDemo />
      <Text fontSize={20} fontWeight="700">
        Preview
      </Text>
      <Markdown label="Rendered document" value={value} onLinkPress={setLink} />
      <Markdown
        label="Reading formats"
        allowImages={false}
        value={
          '#### Details\n\n- [x] Reviewed\n- [ ] To publish\n\n---\n\nAn image shown by its alternative text: ![Project illustration](https://example.com/image.png)'
        }
      />
      {link && <Text role="status">Selected link: {link}</Text>}
      <Text fontSize={20} fontWeight="700">
        Edit the Markdown
      </Text>
      <Text>
        The AI and the upload are simulated: no file is sent or stored.
      </Text>
      <BlockEditor
        label="Document to edit"
        value={value}
        onChange={setValue}
        generate={simulatedGenerate}
        uploadMedia={simulatedUpload}
      />
      <Markdown
        label="Video"
        value={
          '[Flowers, a sample video](https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4 "video")'
        }
      />
      <Text fontSize={20} fontWeight="700">
        Unsupported syntax
      </Text>
      <Markdown
        label="Kept source"
        value={'# Original source\n\n<CustomComponent value={42} />'}
        labels={{
          sourceFallback:
            'This syntax cannot be rendered. Here is the source text, not run.',
        }}
      />
    </Vertical>
  );
}
