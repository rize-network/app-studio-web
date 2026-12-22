import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  ResponsiveProvider,
  ThemeProvider,
  WindowSizeProvider,
} from 'app-studio';
import { ChatComposer } from 'src/components/ChatComposer';
import { computeAnchoredPosition } from 'src/components/AnchoredLayer';
import {
  findMention,
  rankContextItems,
  type ContextItem,
  type ContextSource,
} from 'src/components/ContextPicker';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const wrap = (node: React.ReactNode) =>
  render(
    <WindowSizeProvider>
      <ResponsiveProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </ResponsiveProvider>
    </WindowSizeProvider>
  );

const TEAM = [
  { id: 'clara', name: 'Clara Martin', role: 'Directrice artistique' },
  { id: 'lucas', name: 'Lucas Brun', role: 'Stratège' },
];

const field = () =>
  screen.getByPlaceholderText('Message') as HTMLTextAreaElement;

/** Types as a person does: the caret is at the end. */
const type = (value: string) => {
  const el = field();
  el.focus();
  fireEvent.change(el, { target: { value } });
};

const options = () =>
  screen.queryAllByRole('option').map((node) => node.textContent);

describe('computeAnchoredPosition', () => {
  const viewport = { top: 0, left: 0, width: 1000, height: 800 };
  const layer = { width: 300, height: 380 };

  it('flips to the side with room and stays inside the screen', () => {
    const low = computeAnchoredPosition({
      anchor: { top: 700, left: 900, width: 80, height: 40 },
      layer,
      viewport,
    });
    expect(low.side).toBe('top');
    expect(low.top).toBe(700 - 8 - 380);
    expect(low.left).toBe(1000 - 300 - 8);
  });

  it('scrolls inside itself when neither side is tall enough', () => {
    const tight = computeAnchoredPosition({
      anchor: { top: 380, left: 10, width: 200, height: 40 },
      layer: { width: 300, height: 600 },
      viewport,
      side: 'top',
    });
    expect(tight.side).toBe('top');
    expect(tight.maxHeight).toBe(380 - 16);
    expect(tight.top).toBe(8);
  });

  it('goes over an anchor that fills the screen instead of disappearing', () => {
    const over = computeAnchoredPosition({
      anchor: { top: 55, left: 100, width: 600, height: 740 },
      layer: { width: 300, height: 44 },
      viewport: { top: 46, left: 50, width: 900, height: 650 },
      side: 'top',
      offset: 12,
    });
    expect(over.side).toBe('top');
    expect(over.top).toBe(46 + 8);
    expect(over.maxHeight).toBeGreaterThanOrEqual(44);
  });
});

describe('mention search', () => {
  const items: ContextItem[] = TEAM.map((m) => ({
    id: m.id,
    kind: 'member',
    label: m.name,
    detail: m.role,
  }));
  const found = (query: string) =>
    rankContextItems(items, query).map((item) => item.id);

  it('finds a person by first name, last name, full name or role', () => {
    expect(found('cla')).toEqual(['clara']);
    expect(found('martin')).toEqual(['clara']);
    expect(found('Clara Ma')).toEqual(['clara']);
    expect(found('stratege')).toEqual(['lucas']);
    expect(found('')).toEqual(['clara', 'lucas']);
  });

  it('does not take the end of a sentence for a search', () => {
    expect(found('clara directrice')).toEqual([]);
  });

  it('ignores the @ of an e-mail address', () => {
    expect(findMention('moi@exemple', 11)).toBeNull();
    expect(findMention('avec @Clara M', 13)).toEqual({
      start: 5,
      end: 13,
      query: 'Clara M',
    });
  });
});

describe('ChatComposer context', () => {
  it('shows its menu outside of any container that would cut it', () => {
    const { container } = wrap(
      <div style={{ height: 60, overflow: 'hidden' }}>
        <ChatComposer placeholder="Message" mentions={TEAM} />
      </div>
    );
    type('@');
    expect(options()).toHaveLength(2);
    expect(container.contains(screen.getByRole('listbox'))).toBe(false);
  });

  it('sends the id of the member that was named', async () => {
    const onSubmit = vi.fn();
    wrap(
      <ChatComposer
        placeholder="Message"
        mentions={TEAM}
        submitOnEnter
        onSubmit={onSubmit}
      />
    );
    type('@martin');
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(field().value).toBe('@Clara Martin ');
    type('@Clara Martin regarde');
    expect(screen.queryByRole('listbox')).toBeNull();
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    const [text, files, context] = onSubmit.mock.calls[0];
    expect(text).toBe('@Clara Martin regarde');
    expect(files).toEqual([]);
    expect(context).toMatchObject([{ id: 'clara', kind: 'member' }]);
  });

  it('turns an element of the screen into a chip, and shows where it is', async () => {
    const onSubmit = vi.fn();
    const onPreview = vi.fn();
    const screenSource: ContextSource = {
      id: 'screen',
      label: 'À l’écran',
      items: () => [
        { id: 'titre', kind: 'element', label: 'Titre', detail: 'Texte' },
        { id: 'box', kind: 'element', label: 'Box produit', detail: 'Objet' },
      ],
    };
    wrap(
      <ChatComposer
        placeholder="Message"
        mentions={TEAM}
        contextSources={[screenSource]}
        onContextPreview={onPreview}
        submitOnEnter
        onSubmit={onSubmit}
      />
    );
    type('Agrandis @');
    expect(options()).toHaveLength(4);
    fireEvent.keyDown(field(), { key: 'ArrowDown' });
    expect(onPreview).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 'box' })
    );
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(field().value).toBe('Agrandis ');
    expect(onPreview).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole('listitem')).toHaveTextContent('Box produit');

    type('Agrandis @');
    expect(options()).toHaveLength(3); // the chosen one is not offered again
    fireEvent.keyDown(field(), { key: 'Escape' });
    type('Agrandis');
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        'Agrandis',
        [],
        [expect.objectContaining({ id: 'box', kind: 'element' })]
      )
    );
    await waitFor(() => expect(screen.queryByRole('listitem')).toBeNull());
    expect(field().value).toBe('');
  });

  it('asks a server source, filters on it and drops the answers that come late', async () => {
    const search = vi.fn(
      async (query: string): Promise<ContextItem[]> => [
        { id: `m-${query}`, kind: 'media', label: `Photo ${query}` },
      ]
    );
    wrap(
      <ChatComposer
        placeholder="Message"
        mentions={TEAM}
        contextSources={[{ id: 'media', label: 'Médias', search }]}
      />
    );
    type('@');
    await waitFor(() => expect(search).toHaveBeenCalledTimes(1));
    type('@ph');
    type('@photo');
    await waitFor(() =>
      expect(search).toHaveBeenLastCalledWith(
        'photo',
        expect.objectContaining({ limit: 6 })
      )
    );
    expect(search).toHaveBeenCalledTimes(2); // not once per letter
    fireEvent.click(screen.getByRole('button', { name: 'Médias' }));
    await waitFor(() => expect(options()).toHaveLength(1));
  });

  it('says that a source is not available instead of an empty list', async () => {
    wrap(
      <ChatComposer
        placeholder="Message"
        contextSources={[
          {
            id: 'media',
            label: 'Médias',
            search: async () => {
              throw new Error('503');
            },
          },
        ]}
      />
    );
    type('@');
    expect(
      await screen.findByText(/Indisponible pour le moment : Médias/)
    ).toBeInTheDocument();
  });

  it('keeps the text and says why when the message could not leave', async () => {
    const onSubmit = vi.fn(async () => {
      throw new Error('Hub fermé.');
    });
    wrap(
      <ChatComposer placeholder="Message" submitOnEnter onSubmit={onSubmit} />
    );
    type('Bonjour');
    fireEvent.keyDown(field(), { key: 'Enter' });
    expect(await screen.findByRole('alert')).toHaveTextContent('Hub fermé.');
    expect(field().value).toBe('Bonjour');
  });

  it('empties the field once sent, but not what was typed meanwhile', async () => {
    let leave: () => void = () => undefined;
    const onSubmit = vi.fn(
      () => new Promise<void>((resolve) => (leave = resolve))
    );
    wrap(
      <ChatComposer placeholder="Message" submitOnEnter onSubmit={onSubmit} />
    );
    type('Un');
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    type('Un puis deux');
    await act(async () => leave());
    expect(field().value).toBe('Un puis deux');
    fireEvent.keyDown(field(), { key: 'Enter' });
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    await act(async () => leave());
    expect(field().value).toBe('');
  });
});
