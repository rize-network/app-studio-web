# Drag and drop blocks

While you drag a block of `BlockEditor` on the web, its place is reserved. The other blocks move aside as soon as the target changes, before you release the mouse.

## Usage

````tsx
import React, { useState } from 'react';
import { BlockEditor } from '@app-studio/components';

export function Document() {
  const [markdown, setMarkdown] = useState(
    '# Project\n\nA paragraph to move.\n\n## Steps\n\n- Prepare\n- Ship\n\n```ts\nconst ready = true;\n```'
  );

  return (
    <BlockEditor
      label="Project document"
      value={markdown}
      onChange={setMarkdown}
    />
  );
}
````

There is no prop to set and no dependency to add.

## How a block moves

1. Grab the `⠿` handle of the block. Typing and selecting text still work inside the block.
2. Move the mouse to the place you want. A preview of the whole block follows it.
3. The neighbors move aside in 180 ms. A tinted space keeps the real height of the block, including for a table or a code block.
4. The target is stable while the mouse stays in that space. Going past the middle of a neighbor moves it by one place.
5. Release the mouse inside the editor to apply the new order. The focus returns to the block.

The preview adds nothing to the Markdown, and the document keeps its height.

## Controlled value and history

`value` does not change and `onChange` is not called while you drag. A drop that changes the order calls `onChange(markdown)` once and adds one step to the history. Undo and redo use the same buttons and shortcuts as typing.

A drop at the starting place changes nothing. Escape, a release outside the editor, a resize of the window, a new `value` from outside, or a switch to read-only or disabled cancels the drag and leaves the document as it was. A block cannot be dropped in another editor.

## Accessibility and platforms

With reduced motion on, blocks move at once and the reserved space stays visible.

The menu of the handle also has **Move up** and **Move down**, which work from the keyboard. Change their text with `labels`. In React Native, blocks move with up and down buttons. The reserved space is for the web only.

## Tests

The tests cover the shift before the drop, moves in both directions, blocks of different heights, the stable target, cancelling, history, controlled values, separate editors and reduced motion.

```sh
npm run test:unwatch -- src/__tests__/blockEditor-drag.test.tsx
```

DOM tests do not reproduce a real browser. The gesture still has to be checked by hand in Chrome, Firefox and Safari.
