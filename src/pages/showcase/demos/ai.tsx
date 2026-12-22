import React, { useEffect, useRef, useState } from 'react';
import { Text, Vertical, View } from 'app-studio';
import { Image as ImageIcon, Sparkles, Type } from 'lucide-react';
import { AttachmentGroup } from 'src/components/AttachmentGroup/AttachmentGroup';
import { AudioInput } from 'src/components/AudioInput/AudioInput';
import { BeforeAfterCompare } from 'src/components/BeforeAfterCompare';
import { BlockEditor } from 'src/components/BlockEditor/BlockEditor';
import { Button } from 'src/components/Button/Button';
import { ChatComposer } from 'src/components/ChatComposer';
import { ChatInput } from 'src/components/ChatInput/ChatInput';
import { ChatWidget } from 'src/components/ChatWidget/ChatWidget';
import type { Message } from 'src/components/ChatWidget/ChatWidget/ChatWidget.type';
import {
  ContextPicker,
  type ContextItem,
  type ContextRange,
} from 'src/components/ContextPicker';
import { ContextSelector, entityProps } from 'src/components/ContextSelector';
import { EditComponent } from 'src/components/EditComponent';
import { MediaRangeSelector } from 'src/components/MediaRangeSelector';
import {
  RegionMaskSelector,
  type RegionSelection,
} from 'src/components/RegionMaskSelector';
import { dayScene, duskScene, nightScene } from './artwork';

export const pageItems: ReadonlyArray<ContextItem> = [
  {
    id: 'title',
    kind: 'element',
    label: 'Headline',
    detail: 'Hero',
    mono: 'H',
  },
  {
    id: 'photo',
    kind: 'element',
    label: 'Cover photo',
    detail: 'Hero',
    mono: 'P',
  },
  { id: 'pricing', kind: 'element', label: 'Pricing table', mono: 'T' },
];
const team = [
  { id: 'ada', name: 'Ada Lovelace', role: 'Engineering' },
  { id: 'grace', name: 'Grace Hopper', role: 'Research' },
];

function ChatComposerDemo() {
  const [sent, setSent] = useState('');
  return (
    <Vertical gap={10} width="100%" maxWidth={560}>
      <ChatComposer
        placeholder="Ask for a change, or type @ to point at something"
        inputLabel="Message"
        attachments={false}
        allowVoice={false}
        mentions={team}
        contextSources={[
          { id: 'page', label: 'On this page', items: pageItems },
        ]}
        onSubmit={(text, _files, context) =>
          setSent(
            `Sent “${text}”${
              context?.length
                ? ` about ${context.map((item) => item.label).join(', ')}`
                : ''
            }`
          )
        }
      />
      <Text fontSize={13} color="color-gray-600" role="status" minHeight={20}>
        {sent || 'Type @ to see what the composer can point at.'}
      </Text>
    </Vertical>
  );
}

function BeforeAfterCompareDemo() {
  const [note, setNote] = useState('');
  return (
    <Vertical gap={8} width="100%" maxWidth={560}>
      <BeforeAfterCompare
        kind="image"
        before={dayScene}
        alt="A valley with hills and trees"
        variants={[
          {
            id: 'night',
            label: 'Night',
            value: nightScene,
            swatches: ['#111b4d', '#f4f1de'],
          },
          {
            id: 'dusk',
            label: 'Dusk',
            value: duskScene,
            swatches: ['#ff9a76', '#5c3158'],
          },
        ]}
        labels={{ keep: 'Discard' }}
        onApply={({ variantId }) => setNote(`Applied the ${variantId} version`)}
        onKeep={() => setNote('Kept the original')}
      />
      <Text fontSize={13} color="color-gray-600" role="status" minHeight={20}>
        {note}
      </Text>
    </Vertical>
  );
}

function RegionMaskSelectorDemo() {
  const [selection, setSelection] = useState<RegionSelection | null>(null);
  return (
    <Vertical gap={8} width="100%">
      <RegionMaskSelector
        src={dayScene}
        alt="A valley with hills and trees"
        naturalWidth={960}
        naturalHeight={600}
        onChange={setSelection}
      />
      <Text fontSize={13} color="color-gray-600" role="status">
        {selection
          ? `${Math.round(selection.region.width * 100)} × ${Math.round(
              selection.region.height * 100
            )} % of the picture`
          : 'Draw on the picture'}
      </Text>
    </Vertical>
  );
}

function ContextSelectorDemo() {
  const [ids, setIds] = useState<string[]>(['title']);
  const [items, setItems] = useState<ContextItem[]>([]);
  return (
    <Vertical gap={10} width="100%">
      <ContextSelector
        value={ids}
        onChange={(next, chosen) => {
          setIds(next);
          setItems(chosen);
        }}
        shortcut={false}
        borderRadius={10}
        overflow="hidden"
        backgroundColor="theme-primary-100"
      >
        <img
          src={dayScene}
          alt="Hills in the morning"
          style={{
            display: 'block',
            width: '100%',
            height: 118,
            objectFit: 'cover',
          }}
          {...entityProps({ id: 'cover', label: 'Cover photo' })}
        />
        <Vertical gap={10} padding={16} alignItems="flex-start">
          <Text
            fontWeight="800"
            fontSize={20}
            {...entityProps({ id: 'title', label: 'Headline' })}
          >
            Slow mornings
          </Text>
          <Text
            fontSize={14}
            {...entityProps({ id: 'intro', label: 'Introduction' })}
          >
            Coffee, roasted on Tuesdays.
          </Text>
          <View
            padding="9px 14px"
            borderRadius={8}
            backgroundColor="theme-primary"
            color="color-white"
            fontSize={14}
            fontWeight="700"
            {...entityProps({ id: 'cta', label: 'Order button' })}
          >
            Order a bag
          </View>
        </Vertical>
      </ContextSelector>
      <Text fontSize={13} color="color-gray-600">
        {items.length
          ? `Talking about: ${items.map((item) => item.label).join(', ')}`
          : 'Click a part. Shift adds another.'}
      </Text>
    </Vertical>
  );
}

function ContextPickerDemo() {
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState('');
  return (
    <Vertical gap={8} width="100%" maxWidth={300}>
      <ContextPicker
        listId="showcase-context-list"
        sources={[{ id: 'page', label: 'On this page', items: pageItems }]}
        groups={[{ id: 'page', label: 'On this page', items: pageItems }]}
        activeIndex={active}
        onActivate={setActive}
        onSelect={(item) => setChosen(item.label)}
      />
      <Text fontSize={13} color="color-gray-600" role="status">
        {chosen ? `Picked ${chosen}` : 'Pick an element'}
      </Text>
    </Vertical>
  );
}

const DURATION = 12;
const words = 'We moved the launch to Friday so the team can rest first'
  .split(' ')
  .map((text, index, all) => ({
    text,
    start: (index * DURATION) / all.length,
    end: ((index + 0.9) * DURATION) / all.length,
  }));
const peaks = Array.from({ length: 160 }, (_, index) => {
  const phrase = Math.abs(Math.sin(index / 9)) * 0.7 + 0.15;
  return Math.min(1, phrase * (0.55 + 0.45 * Math.abs(Math.sin(index * 2.7))));
});

/** A quiet hum of the right length, made here: there is no sound file to fetch. */
function useHum(seconds: number) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (typeof URL.createObjectURL !== 'function') return;
    const rate = 8000;
    const count = rate * seconds;
    const view = new DataView(new ArrayBuffer(44 + count * 2));
    const text = (offset: number, value: string) =>
      [...value].forEach((char, i) =>
        view.setUint8(offset + i, char.charCodeAt(0))
      );
    text(0, 'RIFF');
    view.setUint32(4, 36 + count * 2, true);
    text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, rate, true);
    view.setUint32(28, rate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, 'data');
    view.setUint32(40, count * 2, true);
    for (let i = 0; i < count; i++) {
      const peak = peaks[Math.floor((i / count) * peaks.length)];
      view.setInt16(
        44 + i * 2,
        Math.sin((i / rate) * Math.PI * 2 * 174) * peak * 5200,
        true
      );
    }
    const url = URL.createObjectURL(
      new Blob([view.buffer], { type: 'audio/wav' })
    );
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [seconds]);
  return src;
}

function MediaRangeSelectorDemo() {
  const [range, setRange] = useState<ContextRange | null>({ start: 4, end: 7 });
  const src = useHum(DURATION);
  return (
    <View width="100%" maxWidth={560}>
      <MediaRangeSelector
        src={src}
        value={range}
        onChange={setRange}
        peaks={peaks}
        duration={DURATION}
        words={words}
      />
    </View>
  );
}

function EditComponentDemo() {
  const target = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState(false);
  const [bold, setBold] = useState(false);
  return (
    <Vertical gap={10} alignItems="center" paddingTop={40}>
      <div ref={target}>
        <Button
          isAuto
          variant="outline"
          onClick={() => setSelected(!selected)}
          fontWeight={bold ? '800' : '500'}
        >
          {selected ? 'Selected' : 'Select me'}
        </Button>
      </div>
      <EditComponent
        targetElement={selected ? target.current : null}
        onClose={() => setSelected(false)}
        onToolAction={(id) => id === 'text' && setBold(!bold)}
        items={[
          {
            id: 'ask',
            icon: <Sparkles size={16} />,
            label: 'Ask AI',
            special: true,
            actionOnly: true,
          },
          {
            id: 'text',
            icon: <Type size={16} />,
            title: 'Toggle bold',
            actionOnly: true,
          },
          {
            id: 'image',
            icon: <ImageIcon size={16} />,
            title: 'Replace image',
            actionOnly: true,
          },
        ]}
      />
    </Vertical>
  );
}

function ChatInputDemo() {
  const [value, setValue] = useState('');
  const [sent, setSent] = useState('');
  return (
    <Vertical gap={8} width="100%" maxWidth={560}>
      <ChatInput
        autoFocus={false}
        value={value}
        onChange={setValue}
        placeholder="Describe the screen you need"
        onSubmit={(message) => {
          setSent(message);
          setValue('');
        }}
      />
      {sent && (
        <Text fontSize={13} color="color-gray-600" role="status">
          Sent “{sent}”
        </Text>
      )}
    </Vertical>
  );
}

function ChatWidgetDemo() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'user',
      content: 'Can the chart fit a phone?',
    },
    {
      id: '2',
      role: 'assistant',
      content: 'Yes. It follows its container and thins out the axis labels.',
    },
  ]);
  const [draft, setDraft] = useState('');
  return (
    <View width="100%" maxWidth={460}>
      <ChatWidget
        messages={messages}
        inputValue={draft}
        onInputChange={setDraft}
        inputPlaceholder="Reply"
        maxHeight={260}
        size="sm"
        onSubmit={(content) => {
          setDraft('');
          setMessages((list) => [
            ...list,
            { id: String(list.length + 1), role: 'user', content },
          ]);
        }}
      />
    </View>
  );
}

const demoFiles = () => [
  new File(['# Notes'], 'notes.md', { type: 'text/markdown' }),
  new File(['a,b'], 'export.csv', { type: 'text/csv' }),
];
function AttachmentGroupDemo() {
  const [files, setFiles] = useState(demoFiles);
  return files.length ? (
    <AttachmentGroup
      files={files}
      layout="inline"
      onRemove={(index) => setFiles(files.filter((_, i) => i !== index))}
    />
  ) : (
    <Button
      isAuto
      size="sm"
      variant="outline"
      onClick={() => setFiles(demoFiles())}
    >
      Attach two files
    </Button>
  );
}

function AudioInputDemo() {
  const [name, setName] = useState('');
  return (
    <Vertical gap={8} width="100%" maxWidth={280} alignItems="center">
      <AudioInput onAudio={(file) => setName(file.name)} />
      {name && <Text fontSize={13}>{name}</Text>}
    </Vertical>
  );
}

const BlockEditorDemo = () => (
  <View width="100%">
    <BlockEditor
      label="Document"
      defaultValue={
        '## Weekly update\n\nThe **resize handles** answer to the keyboard.\n\n- Charts fit their container\n- Selector can be controlled'
      }
    />
  </View>
);

export const demos: Record<string, React.ComponentType> = {
  ChatComposer: ChatComposerDemo,
  BeforeAfterCompare: BeforeAfterCompareDemo,
  RegionMaskSelector: RegionMaskSelectorDemo,
  ContextSelector: ContextSelectorDemo,
  ContextPicker: ContextPickerDemo,
  MediaRangeSelector: MediaRangeSelectorDemo,
  EditComponent: EditComponentDemo,
  ChatInput: ChatInputDemo,
  ChatWidget: ChatWidgetDemo,
  AttachmentGroup: AttachmentGroupDemo,
  AudioInput: AudioInputDemo,
  BlockEditor: BlockEditorDemo,
};
