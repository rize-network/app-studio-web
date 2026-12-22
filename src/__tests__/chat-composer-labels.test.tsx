import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import {
  ResponsiveProvider,
  ThemeProvider,
  WindowSizeProvider,
} from 'app-studio';
import {
  CHAT_COMPOSER_LABELS,
  ChatAttachments,
  ChatComposer,
  InlineChoiceDeck,
  type ChatActiveChoice,
  type ChatAttachment,
  type ChatComposerLabels,
} from 'src/components/ChatComposer';
import { useChatComposerLabels } from 'src/components/ChatComposer/ChatComposer.labels';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** `Required`: a new label without its French text does not compile. */
const FRENCH: Required<ChatComposerLabels> = {
  submit: 'Envoyer',
  mic: 'Dicter',
  stop: 'Arrêter la génération',
  working: 'Traitement en cours…',
  stopShort: 'Arrêter',
  submitFailed: 'Message non envoyé. Réessayez.',
  overLimit: (extra) =>
    `Retirez ${extra} caractère${extra > 1 ? 's' : ''} avant l’envoi.`,

  attach: 'Joindre des fichiers',
  attachFile: '+ Fichier',
  attachHint: (maxFiles, maxSize) =>
    `Joindre jusqu’à ${maxFiles} fichiers · ${maxSize} Mo chacun · texte, PDF ou image`,
  insertTextFile: 'Insérer un fichier texte',
  files: 'Pièces jointes',
  fileSize: (kilobytes) => `${kilobytes} Ko`,
  excerpt: 'Extrait',
  excerptHint: 'Seul un extrait est utilisé comme contexte',
  notAnalyzed: 'Sans analyse',
  notAnalyzedHint: 'Fichier joint sans analyse du contenu',
  removeFile: (name) => `Retirer ${name}`,
  downloadFile: (name) => `Télécharger ${name}`,
  uploading: 'Import en cours…',
  uploadFailed: 'Import impossible.',
  uploadOffline: 'Import impossible. Vérifiez votre connexion.',
  uploadUnavailable: 'Import indisponible.',
  checkConnection: 'Vérifiez votre connexion.',
  tooManyFiles: (maxFiles) => `Joignez au maximum ${maxFiles} fichiers.`,
  invalidFileSize: (maxSize) =>
    `Joignez un fichier non vide de ${maxSize} Mo maximum.`,
  invalidFileType: 'Choisissez un texte, un PDF, un PNG, un JPEG ou un WebP.',
  invalidTextFile: (maxLength) =>
    `Choisissez un fichier texte de ${maxLength} caractères maximum.`,
  unreadableText: 'Texte vide ou illisible. Utilisez UTF-8.',
  textTooLong: (maxLength) =>
    `Le texte dépasserait la limite de ${maxLength} caractères.`,

  micHint: (maxSeconds) => `Dicter · ${maxSeconds} secondes maximum`,
  dictating: 'Dictée en cours',
  micStarting: 'Ouverture du micro…',
  listening: 'Écoute…',
  transcribing: 'Transcription…',
  cancelDictation: 'Abandonner la dictée',
  stopDictation: 'Arrêter la dictée',
  insertDictation: 'Insérer la dictée',
  sendDictation: 'Transcrire et envoyer',
  spaceBeforeMarks: true,
  dictated: 'Brouillon dicté',
  undoDictation: 'Annuler la dictée',
  dictationUnavailable: 'La dictée est indisponible.',
  dictationTooShort: 'Dictée trop courte.',
  noSpeech: 'Aucune parole détectée.',
  transcriptionFailed: 'La transcription a échoué.',
  micUnsupported: 'Micro indisponible dans ce navigateur.',
  micDenied: 'Autorisez le micro dans le navigateur.',
  micUnavailable: 'Micro indisponible.',

  mention: 'Citer un élément, un média ou un membre (@)',
  mentionMembers: 'Mentionner un ou plusieurs membres',
  members: 'Équipe',
  context: 'Contexte du message',
  removeContext: 'Retirer',
  picker: {
    filter: 'Filtrer',
    all: 'Tout',
    list: 'Éléments à citer',
    empty: 'Aucun résultat',
    loading: 'Recherche…',
    failed: (sources) => `Indisponible pour le moment : ${sources}`,
  },

  defer: 'Plus tard',
  revise: 'Recharger les choix',
  confirm: 'Confirmer ce choix',
  previousQuestion: 'Question précédente',
  nextQuestion: 'Question suivante',
  questionPosition: (position, count) => `${position} sur ${count}`,
  recommended: 'Recommandé',
  example: (text) => `Exemple : ${text}`,
  sampleBrand: 'Votre marque',
  sampleHeading: 'Une identité claire et mémorable',
  sampleBody:
    'Chaque détail crée une expérience cohérente et lisible au quotidien.',
  fonts: (brand, heading, body) =>
    `Marque : ${brand} · Titres : ${heading} · Texte : ${body}`,
  selected: (count) => `${count} sélectionné${count > 1 ? 's' : ''}`,
  selectedOf: (count, total, remaining) =>
    `${count} / ${total} sélectionnés · ${
      remaining > 0 ? `Choisissez-en encore ${remaining}` : 'Prêt à confirmer'
    }`,
  revising: 'Chargement de nouvelles options…',
  noChoices: 'Demandez de nouveaux choix, ou répondez ci-dessous.',
};

const wrap = (node: React.ReactNode) =>
  render(
    <WindowSizeProvider>
      <ResponsiveProvider>
        <ThemeProvider>{node}</ThemeProvider>
      </ResponsiveProvider>
    </WindowSizeProvider>
  );

const ATTRIBUTES = ['aria-label', 'title', 'placeholder', 'alt'];

/** Everything a person reads or hears, menus outside of the composer included. */
const visibleTexts = (): string[] =>
  [...document.body.querySelectorAll('*')]
    .filter((node) => !['STYLE', 'SCRIPT'].includes(node.tagName))
    .flatMap((node) => [
      ...[...node.childNodes]
        .filter((child) => child.nodeType === Node.TEXT_NODE)
        .map((child) => child.textContent ?? ''),
      ...ATTRIBUTES.map((name) => node.getAttribute(name) ?? ''),
    ])
    .map((text) => text.trim())
    .filter(Boolean);

const ENGLISH_WORDS =
  /\b(Attach|Body|Brand|Cancel|characters?|Check|Choose|Confirm|Context of|Dictat\w+|Download|Empty|Example|Excerpt|Filter|Headings|Insert|KB|Later|Listening|Loading|MB|Mention|more|Next question|No results|not|\d of \d|Previous|Ready|Recommended|Reload|Remove|Searching|seconds|selected|Send|Starting|Stop|Team|Transcrib\w+|Unavailable|Undo|Upload\w*|Working|your)\b/i;
const ENGLISH_DEFAULTS = Object.values(CHAT_COMPOSER_LABELS).filter(
  (label): label is string => typeof label === 'string'
);

const expectNoEnglish = () => {
  const texts = visibleTexts();
  expect(texts.length).toBeGreaterThan(0);
  expect(
    texts.filter(
      (text) =>
        ENGLISH_WORDS.test(text) ||
        ENGLISH_DEFAULTS.some((label) => text.includes(label))
    )
  ).toEqual([]);
};

const FILES: ChatAttachment[] = [
  { id: 'brief', name: 'brief.md', size: 2048, readable: true },
  { id: 'logo', name: 'logo.png', size: 512 },
];

const DECK: ChatActiveChoice = {
  question: 'Which look fits the shop?',
  workerName: 'Ada Lovelace',
  questionIndex: 0,
  questionCount: 3,
  onDefer: () => undefined,
  onRevise: () => undefined,
  onConfirm: () => undefined,
  onSelect: () => undefined,
  multiple: true,
  minSelections: 2,
  maxSelections: 2,
  selectedIds: ['plain'],
  options: [
    { id: 'plain', value: 'plain', title: 'Plain', recommended: true },
    {
      id: 'symbol',
      value: 'symbol',
      title: 'Leaf',
      previewKind: 'symbol',
      concreteExample: 'a leaf next to the name',
      recommended: true,
    },
    {
      id: 'type',
      value: 'type',
      title: 'Serif',
      recommended: true,
      typography: { brandFont: 'Lora', headingFont: 'Lora', bodyFont: 'Inter' },
    },
    {
      id: 'palette',
      value: 'palette',
      title: 'Forest',
      previewKind: 'palette',
      colors: ['#14532d', '#f0fdf4'],
      recommended: true,
    },
    {
      id: 'logo',
      value: 'logo',
      title: 'Badge',
      svgUrl: '/badge.svg',
      recommended: true,
    },
  ],
};

const composer = (props: React.ComponentProps<typeof ChatComposer> = {}) => (
  <ChatComposer placeholder="Write here" labels={FRENCH} {...props} />
);
const fileInput = (container: HTMLElement) =>
  container.querySelector('input[type="file"]') as HTMLInputElement;

describe('ChatComposer in another language', () => {
  it('shows no English when nothing happens', () => {
    wrap(composer({ allowVoice: true }));
    expectNoEnglish();
    expect(screen.getByRole('button', { name: 'Envoyer' })).toBeInTheDocument();
    expect(screen.getByTitle('Insérer un fichier texte')).toBeInTheDocument();
    expect(
      screen.getByTitle('Dicter · 60 secondes maximum')
    ).toBeInTheDocument();
  });

  it('shows no English while an answer is written, nor over the limit', () => {
    wrap(composer({ working: true, value: 'Too long', maxLength: 3 }));
    expectNoEnglish();
    expect(screen.getByText('Traitement en cours…')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Retirez 5 caractères avant l’envoi.'
    );
  });

  it('shows no English with attachments', async () => {
    let refuse: (reason: Error) => void = () => undefined;
    const { container } = wrap(
      <>
        {composer({
          attachments: true,
          initialFiles: FILES,
          onUpload: () => new Promise((_, reject) => (refuse = reject)),
        })}
        <ChatAttachments files={FILES} labels={FRENCH} />
      </>
    );
    expectNoEnglish();
    expect(
      screen.getByRole('list', { name: 'Pièces jointes' })
    ).toHaveTextContent('brief.md2 Ko · Extrait');
    expect(
      screen.getByRole('button', { name: 'Retirer logo.png' })
    ).toBeInTheDocument();
    expect(screen.getByTitle('Télécharger brief.md')).toBeInTheDocument();
    expect(
      screen.getByTitle(
        'Joindre jusqu’à 4 fichiers · 5 Mo chacun · texte, PDF ou image'
      )
    ).toBeInTheDocument();

    fireEvent.change(fileInput(container), {
      target: { files: [new File(['x'], 'plan.md')] },
    });
    expect(await screen.findByText('Import en cours…')).toBeInTheDocument();
    expectNoEnglish();
    await act(async () => refuse(new TypeError('Failed to fetch')));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'plan.md · Vérifiez votre connexion.'
    );
    expectNoEnglish();
  });

  it.each([
    [
      'too many files',
      ['a.md', 'b.md', 'c.md', 'd.md', 'e.md'],
      'Joignez au maximum 4 fichiers.',
    ],
    [
      'a wrong type',
      ['a.exe'],
      'Choisissez un texte, un PDF, un PNG, un JPEG ou un WebP.',
    ],
  ])('refuses %s without English', async (_, names, message) => {
    const { container } = wrap(
      composer({ attachments: true, onUpload: vi.fn() })
    );
    fireEvent.change(fileInput(container), {
      target: { files: names.map((name) => new File(['x'], name)) },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expectNoEnglish();
  });

  it('shows no English with a deck of choices of every kind', () => {
    const { rerender } = wrap(composer({ activeChoice: DECK }));
    expectNoEnglish();
    expect(screen.getByText('1 sur 3')).toBeInTheDocument();
    expect(screen.getAllByText('Recommandé')).toHaveLength(5);
    expect(
      screen.getByText('Exemple : a leaf next to the name')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Marque : Lora · Titres : Lora · Texte : Inter')
    ).toBeInTheDocument();
    expect(
      screen.getByText('1 / 2 sélectionnés · Choisissez-en encore 1')
    ).toBeInTheDocument();
    for (const revising of [false, true]) {
      rerender(
        <WindowSizeProvider>
          <ResponsiveProvider>
            <ThemeProvider>
              <InlineChoiceDeck
                activeChoice={{ ...DECK, options: [], revising }}
                labels={FRENCH}
              />
            </ThemeProvider>
          </ResponsiveProvider>
        </WindowSizeProvider>
      );
      expectNoEnglish();
    }
  });

  it('shows no English in the @ menu, nor on what was chosen', () => {
    wrap(
      composer({
        contextSources: [
          {
            id: 'page',
            label: 'On this page',
            items: [{ id: 'title', kind: 'element', label: 'Headline' }],
          },
        ],
      })
    );
    const field = screen.getByPlaceholderText('Write here');
    field.focus();
    fireEvent.change(field, { target: { value: '@' } });
    expect(
      screen.getByRole('listbox', { name: 'Éléments à citer' })
    ).toBeInTheDocument();
    expectNoEnglish();
    fireEvent.keyDown(field, { key: 'Enter' });
    expect(
      screen.getByRole('list', { name: 'Contexte du message' })
    ).toHaveTextContent('Headline');
    expect(
      screen.getByRole('button', { name: 'Retirer Headline' })
    ).toBeInTheDocument();
    expectNoEnglish();
  });

  it('names the group of the members', () => {
    wrap(composer({ mentions: [{ id: 'ada', name: 'Ada Lovelace' }] }));
    const field = screen.getByPlaceholderText('Write here');
    field.focus();
    fireEvent.change(field, { target: { value: '@' } });
    expect(screen.getByRole('group', { name: 'Équipe' })).toBeInTheDocument();
    expectNoEnglish();
  });

  it('shows no English while dictating, nor when it is too short', async () => {
    vi.stubGlobal(
      'AudioContext',
      class {
        sampleRate = 16000;
        destination = {};
        resume = async () => undefined;
        close = async () => undefined;
        createMediaStreamSource = () => ({
          connect: () => undefined,
          disconnect: () => undefined,
        });
        createScriptProcessor = () => ({
          connect: () => undefined,
          disconnect: () => undefined,
        });
      }
    );
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: async () => ({ getTracks: () => [] }) },
    });
    wrap(composer({ onTranscribe: vi.fn() }));
    fireEvent.click(screen.getByRole('button', { name: 'Dicter' }));
    expect(
      screen.getByRole('group', { name: 'Dictée en cours' })
    ).toHaveTextContent('Ouverture du micro…');
    expectNoEnglish();
    const stop = screen.getByRole('button', { name: 'Arrêter la dictée' });
    await waitFor(() => expect(stop).toBeEnabled());
    expectNoEnglish();
    await act(async () => {
      fireEvent.click(stop);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Dictée trop courte.'
    );
    expectNoEnglish();
  });
});

describe('ChatComposer labels', () => {
  it('are in English when none is given', () => {
    const { container } = wrap(
      <ChatComposer
        attachments
        allowVoice
        placeholder="Message"
        initialFiles={FILES}
        mentions={[{ id: 'ada', name: 'Ada Lovelace' }]}
      />
    );
    const texts = visibleTexts();
    for (const text of [
      'Attachments',
      'Only an excerpt is used as context',
      'Excerpt',
      'The file is attached, but its content is not analyzed',
      'Not analyzed',
      'Remove brief.md',
      'Attach files',
      'Attach up to 4 files · 5 MB each · text, PDF or image',
      'Mention one or more members',
      'Dictate',
      'Dictate · 60 seconds at most',
      'Send',
    ]) {
      expect(texts).toContain(text);
    }
    expect(container).toHaveTextContent('2 KB · Excerpt');
    cleanup();

    wrap(<ChatComposer working value="Hello!!" maxLength={5} />);
    expect(visibleTexts()).toEqual(
      expect.arrayContaining([
        'Insert a text file',
        'Working…',
        'Stop generating',
        'Remove 2 characters before sending.',
      ])
    );
    cleanup();

    wrap(<ChatComposer activeChoice={DECK} />);
    expect(visibleTexts()).toEqual(
      expect.arrayContaining([
        'Previous question',
        '1 of 3',
        'Next question',
        'Later',
        'Reload the options',
        'Recommended',
        'Example: a leaf next to the name',
        'Your brand',
        'A clear, memorable identity',
        'Every detail makes the whole consistent and easy to read.',
        'Brand: Lora · Headings: Lora · Body: Inter',
        '1 / 2 selected · Choose 1 more',
        'Confirm this choice',
      ])
    );
  });

  it('give way to the props that already existed', () => {
    const own = {
      submitLabel: 'Go',
      micLabel: 'Talk',
      stopLabel: 'Halt',
      workingLabel: 'Thinking',
    };
    const activeChoice = {
      ...DECK,
      deferLabel: 'Not now',
      reviseLabel: 'Shuffle',
      confirmLabel: 'Take these',
    };
    wrap(composer({ ...own, allowVoice: true, activeChoice }));
    for (const name of ['Go', 'Talk', 'Not now', 'Shuffle', 'Take these']) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }
    cleanup();
    wrap(composer({ ...own, working: true }));
    expect(screen.getByRole('button', { name: 'Halt' })).toBeInTheDocument();
    expect(screen.getByText('Thinking')).toBeInTheDocument();
  });

  it('complete a partial set, and stay the same object between renders', () => {
    const given = { submit: 'Go' };
    const { result, rerender } = renderHook(() => useChatComposerLabels(given));
    const first = result.current;
    expect(first).toEqual({ ...CHAT_COMPOSER_LABELS, submit: 'Go' });
    rerender();
    expect(result.current).toBe(first);
  });
});
