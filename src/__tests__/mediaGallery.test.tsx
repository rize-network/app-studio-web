import React from 'react';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { vi } from 'vitest';
import { ThemeProvider } from 'app-studio';
import {
  JustifiedMediaGrid,
  computeJustifiedMediaRows,
} from '../components/JustifiedMediaGrid/JustifiedMediaGrid';
import { MediaLightbox } from '../components/MediaLightbox/MediaLightbox';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const sampleItems = [
  {
    id: '1',
    src: '/img/1.jpg',
    alt: 'Sunset over water',
    width: 1600,
    height: 900,
  },
  {
    id: '2',
    src: '/img/2.jpg',
    alt: 'Portrait sketch',
    width: 600,
    height: 900,
  },
  {
    id: '3',
    src: '/img/3.jpg',
    alt: 'Wide studio shot',
    width: 1200,
    height: 800,
  },
  {
    id: '4',
    src: '/img/4.jpg',
    alt: 'Square thumbnail',
    width: 800,
    height: 800,
  },
];

test('computeJustifiedMediaRows preserves aspect ratios and equal heights per row', () => {
  const rows = computeJustifiedMediaRows(sampleItems, {
    containerWidth: 600,
    targetRowHeight: 180,
    gap: 8,
    lastRowBehavior: 'left',
  });
  expect(rows.length).toBeGreaterThanOrEqual(2);
  for (const row of rows) {
    for (const tile of row.tiles) {
      expect(tile.height).toBeCloseTo(row.height, 4);
      expect(tile.width / tile.height).toBeCloseTo(tile.aspectRatio, 3);
    }
    if (!row.isLastRow) {
      const sumWidth =
        row.tiles.reduce((acc, t) => acc + t.width, 0) +
        (row.tiles.length - 1) * 8;
      expect(sumWidth).toBeCloseTo(600, 1);
    }
  }

  const justifiedLast = computeJustifiedMediaRows(sampleItems, {
    containerWidth: 600,
    targetRowHeight: 180,
    gap: 8,
    lastRowBehavior: 'justify',
  });
  const lastRow = justifiedLast[justifiedLast.length - 1];
  const lastSum =
    lastRow.tiles.reduce((acc, t) => acc + t.width, 0) +
    (lastRow.tiles.length - 1) * 8;
  expect(lastSum).toBeCloseTo(600, 1);
});

test('JustifiedMediaGrid renders equal-height rows and 44px accessible button tiles', () => {
  const onItemPress = vi.fn();
  render(
    <ThemeProvider>
      <JustifiedMediaGrid
        items={sampleItems}
        initialWidth={640}
        targetRowHeight={180}
        gap={8}
        onItemPress={onItemPress}
      />
    </ThemeProvider>
  );

  const group = screen.getByRole('group', { name: 'Media gallery' });
  expect(group.querySelectorAll('[data-justified-row]').length).toBeGreaterThan(
    0
  );

  const tile = screen.getByRole('button', { name: 'Sunset over water' });
  expect(tile).toHaveAttribute('type', 'button');
  expect(tile).toHaveStyle({ minWidth: '44px', minHeight: '44px' });
  expect(screen.getByAltText('Portrait sketch')).toBeInTheDocument();

  fireEvent.click(tile);
  expect(onItemPress).toHaveBeenCalledWith(sampleItems[0], 0);
});

test('MediaLightbox supports modal semantics, focus return, keyboard navigation, editable target guard, and thumbnails', async () => {
  const onClose = vi.fn();
  const lightboxItems = [
    {
      id: 'a',
      src: '/a.jpg',
      title: 'Frame A',
      alt: 'Alt A',
      caption: 'Caption A',
    },
    {
      id: 'b',
      src: '/b.mp4',
      type: 'video' as const,
      title: 'Clip B',
      caption: 'Caption B',
    },
    { id: 'c', src: '/c.mp3', type: 'audio' as const, title: 'Track C' },
  ];

  function Harness({ loop = true }: { loop?: boolean }) {
    const [open, setOpen] = React.useState(false);
    return (
      <ThemeProvider>
        <button type="button" onClick={() => setOpen(true)}>
          Open lightbox
        </button>
        <MediaLightbox
          isOpen={open}
          items={lightboxItems}
          loop={loop}
          showThumbnails
          onClose={() => {
            onClose();
            setOpen(false);
          }}
          renderActions={() => <input aria-label="Note" defaultValue="" />}
        />
      </ThemeProvider>
    );
  }

  const { rerender } = render(<Harness />);
  const opener = screen.getByRole('button', { name: 'Open lightbox' });
  opener.focus();
  fireEvent.click(opener);

  const dialog = screen.getByRole('dialog');
  expect(dialog).toHaveAttribute('aria-modal', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('1 / 3');
  expect(screen.getByText('Caption A')).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: 'Close media preview' })
  ).toHaveStyle({
    minWidth: '44px',
    minHeight: '44px',
  });

  // Keystrokes inside an editable field do not trigger lightbox navigation.
  const noteInput = screen.getByRole('textbox', { name: 'Note' });
  fireEvent.keyDown(noteInput, { key: 'ArrowRight' });
  expect(screen.getByRole('status')).toHaveTextContent('1 / 3');

  // Keyboard navigation across image, video, and audio items.
  fireEvent.keyDown(dialog, { key: 'ArrowRight' });
  expect(screen.getByRole('status')).toHaveTextContent('2 / 3');
  expect(dialog.querySelector('video')).toBeInTheDocument();

  fireEvent.keyDown(dialog, { key: 'ArrowRight' });
  expect(screen.getByRole('status')).toHaveTextContent('3 / 3');
  expect(dialog.querySelector('audio')).toBeInTheDocument();

  // Loop wraps back to first item.
  fireEvent.keyDown(dialog, { key: 'ArrowRight' });
  expect(screen.getByRole('status')).toHaveTextContent('1 / 3');

  // End & Home jump to bounds.
  fireEvent.keyDown(dialog, { key: 'End' });
  expect(screen.getByRole('status')).toHaveTextContent('3 / 3');
  fireEvent.keyDown(dialog, { key: 'Home' });
  expect(screen.getByRole('status')).toHaveTextContent('1 / 3');

  // Thumbnail click switches active item and sets aria-current.
  const strip = within(dialog).getByRole('group', { name: 'Media thumbnails' });
  const thumbs = within(strip).getAllByRole('button');
  fireEvent.click(thumbs[1]);
  expect(thumbs[1]).toHaveAttribute('aria-current', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('2 / 3');

  // Escape closes and returns focus to opener.
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledOnce();
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(opener).toHaveFocus();

  // loop={false} stops at boundaries.
  rerender(<Harness loop={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Open lightbox' }));
  const nonLoopDialog = screen.getByRole('dialog');
  expect(screen.getByRole('button', { name: 'Next media' })).not.toBeDisabled();
  fireEvent.keyDown(nonLoopDialog, { key: 'Home' });
  expect(screen.getByRole('button', { name: 'Previous media' })).toBeDisabled();
});
