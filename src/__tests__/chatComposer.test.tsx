import React, { useState } from 'react';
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
import {
  ChatAttachments,
  ChatComposer,
  InlineChoiceDeck,
  computeChoiceColumns,
  insertDictationText,
  type ChatAttachment,
} from 'src/components/ChatComposer';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <WindowSizeProvider>
      <ResponsiveProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </ResponsiveProvider>
    </WindowSizeProvider>
  );
}

describe('ChatComposer (@app-studio/components)', () => {
  it('submits text with Enter when submitOnEnter is enabled and ignores Shift+Enter', async () => {
    const onSubmit = vi.fn();
    render(
      <Wrapper>
        <ChatComposer
          placeholder="Écrire un message"
          submitOnEnter
          onSubmit={onSubmit}
        />
      </Wrapper>
    );

    const textarea = screen.getByPlaceholderText('Écrire un message');
    fireEvent.change(textarea, { target: { value: 'Bonjour Studio' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(textarea, { key: 'Enter' });
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith('Bonjour Studio', []);
    });
  });

  it('uploads multiple files via onUpload, renders attachment chips, and submits with files', async () => {
    const onUpload = vi.fn(
      async (file: File): Promise<ChatAttachment> => ({
        id: `up-${file.name}`,
        name: file.name,
        size: file.size,
        readable: true,
      })
    );
    const onSubmit = vi.fn();

    const { container } = render(
      <Wrapper>
        <ChatComposer
          attachments
          placeholder="Message avec fichiers"
          onUpload={onUpload}
          onSubmit={onSubmit}
          resolveAttachmentUrl={(item) => `/media/${item.id}`}
        />
      </Wrapper>
    );

    const fileInput = container.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement;
    const f1 = new File(['hello world'], 'brief.md', { type: 'text/markdown' });
    const f2 = new File(['png-bytes'], 'logo.png', { type: 'image/png' });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [f1, f2] } });
    });

    await waitFor(() => {
      expect(onUpload).toHaveBeenCalledTimes(2);
      expect(screen.getByText('brief.md')).toBeInTheDocument();
      expect(screen.getByText('logo.png')).toBeInTheDocument();
    });

    const submitBtn = container.querySelector(
      '[data-chat-submit]'
    ) as HTMLButtonElement;
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith('', [
        { id: 'up-brief.md', name: 'brief.md', size: f1.size, readable: true },
        { id: 'up-logo.png', name: 'logo.png', size: f2.size, readable: true },
      ]);
    });
  });

  it('captures PCM audio, transcribes via onTranscribe, inserts text, and supports undo', async () => {
    const onTranscribe = vi.fn(async (pcm: ArrayBuffer) => {
      expect(pcm.byteLength).toBeGreaterThan(0);
      return { text: 'Créer le tableau de bord' };
    });

    const stopTrack = vi.fn();
    let audioCb:
      | ((ev: {
          inputBuffer: { getChannelData: (c: number) => Float32Array };
        }) => void)
      | null = null;

    class MockAudioContext {
      sampleRate = 16000;
      destination = {};
      resume = vi.fn(async () => {});
      close = vi.fn(async () => {});
      createMediaStreamSource = vi.fn(() => ({
        connect: vi.fn(),
        disconnect: vi.fn(),
      }));
      createScriptProcessor = vi.fn(() => {
        const node = {
          connect: vi.fn(),
          disconnect: vi.fn(),
          set onaudioprocess(fn: typeof audioCb) {
            audioCb = fn;
          },
          get onaudioprocess() {
            return audioCb;
          },
        };
        return node;
      });
    }

    vi.stubGlobal('AudioContext', MockAudioContext);
    vi.stubGlobal('OfflineAudioContext', undefined);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn(async () => ({
          getTracks: () => [{ stop: stopTrack }],
        })),
      },
    });

    const { container } = render(
      <Wrapper>
        <ChatComposer
          placeholder="Parlez ou écrivez"
          defaultValue="Objectif :"
          onTranscribe={onTranscribe}
        />
      </Wrapper>
    );

    const micButton = container.querySelector(
      '[data-mic]'
    ) as HTMLButtonElement;
    expect(micButton).toBeTruthy();

    await act(async () => {
      fireEvent.click(micButton);
    });

    await waitFor(() => {
      expect(container.querySelector('[data-voice-bar]')).toBeTruthy();
    });

    // Feed 0.5s of audio at 16kHz (8000 samples > 0.35s minimum)
    act(() => {
      const samples = new Float32Array(8000).fill(0.25);
      audioCb?.({ inputBuffer: { getChannelData: () => samples } });
    });

    const stopVoiceBtn = container.querySelector(
      '[data-voice-stop]'
    ) as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(stopVoiceBtn);
    });

    await waitFor(() => {
      expect(onTranscribe).toHaveBeenCalledTimes(1);
      expect(
        (
          screen.getByPlaceholderText(
            'Parlez ou écrivez'
          ) as HTMLTextAreaElement
        ).value
      ).toBe('Objectif : Créer le tableau de bord');
    });

    expect(screen.getByTestId('voice-draft-bar')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Undo dictation'));
    expect(
      (screen.getByPlaceholderText('Parlez ou écrivez') as HTMLTextAreaElement)
        .value
    ).toBe('Objectif :');
    expect(stopTrack).toHaveBeenCalled();
  });

  it('renders InlineChoiceDeck with multi-select confirmation and ChatAttachments', () => {
    const onConfirm = vi.fn();
    const onSelect = vi.fn();

    const Harness = () => {
      const [selected, setSelected] = useState<string[]>(['a']);
      return (
        <Wrapper>
          <InlineChoiceDeck
            activeChoice={{
              question: 'Choisissez vos modules',
              multiple: true,
              minSelections: 1,
              maxSelections: 2,
              selectedIds: selected,
              options: [
                { id: 'a', value: 'auth', title: 'Auth', recommended: true },
                { id: 'b', value: 'billing', title: 'Billing' },
              ],
              onSelect: (opt) => {
                onSelect(opt);
                setSelected((prev) =>
                  prev.includes(opt.id!) ? prev : [...prev, opt.id!]
                );
              },
              onConfirm,
            }}
          />
          <ChatAttachments
            files={[{ id: 'f1', name: 'spec.pdf', size: 2048 }]}
            resolveAttachmentUrl={(item) => `/downloads/${item.id}`}
          />
        </Wrapper>
      );
    };

    render(<Harness />);
    expect(screen.getByText('Choisissez vos modules')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('chat-choice-option-1'));
    expect(onSelect).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('chat-input-choices-confirm'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByText('spec.pdf')).toBeInTheDocument();
  });

  it('exposes insertDictationText and computeChoiceColumns utilities', () => {
    expect(insertDictationText('Hello', 5, 5, 'world!')).toEqual({
      value: 'Hello world!',
      caret: 12,
    });
    // French writes a space before the mark: it asks for it.
    expect(insertDictationText('Bonjour', 7, 7, 'le monde!', true)).toEqual({
      value: 'Bonjour le monde !',
      caret: 18,
    });
    expect(computeChoiceColumns('xs', 3, 'standard')).toBe(1);
    expect(computeChoiceColumns('md', 3, 'standard')).toBe(3);
    expect(computeChoiceColumns('md', 3, 'typography')).toBe(2);
  });
});
