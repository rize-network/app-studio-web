import React, { useState } from 'react';
import { Horizontal, Text, Vertical } from 'app-studio';
import { Check, UserPlus } from 'lucide-react';
import { Avatar } from 'src/components/Avatar/Avatar';
import { Badge } from 'src/components/Badge/Badge';
import { BeforeAfterCompare } from 'src/components/BeforeAfterCompare';
import { Button } from 'src/components/Button/Button';
import { Chart } from 'src/components/Chart/Chart';
import { Checkbox } from 'src/components/Form/Checkbox/Checkbox';
import { Select } from 'src/components/Form/Select/Select';
import { Switch } from 'src/components/Form/Switch/Switch';
import { TextArea } from 'src/components/Form/TextArea/TextArea';
import { TextField } from 'src/components/Form/TextField/TextField';
import { OTPInput } from 'src/components/OTPInput/OTPInput';
import { Pagination } from 'src/components/Pagination/Pagination';
import { ProgressBar } from 'src/components/ProgressBar/ProgressBar';
import { Slider } from 'src/components/Slider/Slider';
import { StatusIndicator } from 'src/components/StatusIndicator/StatusIndicator';
import { ToggleGroup } from 'src/components/ToggleGroup/ToggleGroup';
import { Tabs } from 'src/components/Tabs/Tabs';
import { dayScene, duskScene, nightScene } from './demos/artwork';
import { ThemeStage } from './ThemeStage';
import './showcase.css';

const Tile = ({
  title,
  uses,
  area,
  children,
}: {
  title: string;
  /** The components it is made of, each a link to its page. */
  uses: string[];
  area: string;
  children: React.ReactNode;
}) => (
  <section className="s-tile" style={{ gridArea: area }} aria-label={title}>
    <h3>{title}</h3>
    <div className="s-tile-body">{children}</div>
    <p className="s-tile-uses">
      {uses.map((name) => (
        <a key={name} href={`/docs/${name}`}>
          {name}
        </a>
      ))}
    </p>
  </section>
);

const revenue = {
  Revenue: {
    type: 'area' as const,
    series: [
      {
        name: 'Revenue',
        data: [31, 38, 36, 52, 61, 74, 88],
        color: 'theme-primary',
      },
    ],
    format: (value: number) => `€${value}k`,
  },
  Orders: {
    type: 'bar' as const,
    series: [
      { name: 'Web', data: [210, 260, 240, 320, 380, 410, 460] },
      { name: 'App', data: [90, 120, 160, 190, 260, 330, 390] },
    ],
    format: (value: number) => String(value),
  },
};

function Sales() {
  return (
    <Tabs
      defaultValue="Revenue"
      tabs={(Object.keys(revenue) as Array<keyof typeof revenue>).map(
        (name) => ({
          title: name,
          value: name,
          content: (
            <Chart
              type={revenue[name].type}
              height={310}
              formatValue={revenue[name].format}
              data={{
                labels: ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                series: revenue[name].series,
              }}
            />
          ),
        })
      )}
    />
  );
}

function Invite() {
  const [email, setEmail] = useState('grace@atlas.dev');
  const [role, setRole] = useState<string | string[]>('editor');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [copy, setCopy] = useState(false);
  const valid = /^\S+@\S+\.\S+$/.test(email);
  const send = () => {
    setState('sending');
    window.setTimeout(() => setState('sent'), 1100);
  };
  return (
    <Vertical gap={14}>
      <TextField
        label="Email"
        value={email}
        onChange={(value: string) => {
          setEmail(value);
          setState('idle');
        }}
        error={email && !valid ? 'Enter a complete address' : undefined}
      />
      <Select
        label="Role"
        value={role}
        onChange={setRole}
        options={[
          { label: 'Viewer', value: 'viewer' },
          { label: 'Editor', value: 'editor' },
          { label: 'Admin', value: 'admin' },
        ]}
      />
      <TextArea
        label="Message"
        placeholder="What is the project about?"
        rows={2}
      />
      <Checkbox label="Send me a copy" isChecked={copy} onChange={setCopy} />
      <Button
        isFilled
        isLoading={state === 'sending'}
        isDisabled={!valid}
        onClick={send}
        rightIcon={
          state === 'sent' ? <Check size={16} /> : <UserPlus size={16} />
        }
      >
        {state === 'sent' ? 'Invitation sent' : 'Send invitation'}
      </Button>
    </Vertical>
  );
}

function Preferences() {
  const [summary, setSummary] = useState(true);
  const [volume, setVolume] = useState(60);
  const [mentions, setMentions] = useState(true);
  return (
    <Vertical gap={18}>
      <Horizontal justifyContent="space-between" alignItems="center" gap={12}>
        <Text fontSize={14}>Weekly summary</Text>
        <Switch
          aria-label="Weekly summary"
          isChecked={summary}
          onChange={setSummary}
        />
      </Horizontal>
      <Horizontal justifyContent="space-between" alignItems="center" gap={12}>
        <Text fontSize={14}>Mentions</Text>
        <Switch
          aria-label="Mentions"
          isChecked={mentions}
          onChange={setMentions}
        />
      </Horizontal>
      <Vertical gap={8}>
        <Text fontSize={14}>Send by</Text>
        <ToggleGroup
          aria-label="Send by"
          items={[
            { id: 'mail', value: 'Email', isActive: true },
            { id: 'push', value: 'Push', isActive: true },
            { id: 'sms', value: 'Text message' },
          ]}
        />
      </Vertical>
      <Vertical gap={12}>
        <Horizontal justifyContent="space-between">
          <Text fontSize={14}>Volume</Text>
          <Text fontSize={14} fontVariantNumeric="tabular-nums">
            {volume}%
          </Text>
        </Horizontal>
        <Slider ariaLabel="Volume" value={volume} onChange={setVolume} />
      </Vertical>
    </Vertical>
  );
}

const people = [
  ['Ada Lovelace', 'AL', 'success', 'Owner'],
  ['Grace Hopper', 'GH', 'success', 'Editor'],
  ['Alan Turing', 'AT', 'warning', 'Viewer'],
  ['Barbara Liskov', 'BL', 'success', 'Editor'],
  ['Edsger Dijkstra', 'ED', 'error', 'Viewer'],
  ['Radia Perlman', 'RP', 'success', 'Admin'],
  ['Katherine Johnson', 'KJ', 'success', 'Editor'],
  ['Tim Berners-Lee', 'TB', 'warning', 'Viewer'],
  ['Margaret Hamilton', 'MH', 'success', 'Admin'],
  ['Donald Knuth', 'DK', 'success', 'Viewer'],
] as const;
function Team() {
  const [page, setPage] = useState(1);
  return (
    <Vertical gap={14}>
      {people
        .slice((page - 1) * 5, page * 5)
        .map(([name, mono, status, role]) => (
          <Horizontal key={name} gap={11} alignItems="center">
            <Avatar src="" fallback={mono} size="sm" />
            <Text fontSize={14} fontWeight="600" flex={1} minWidth={0}>
              {name}
            </Text>
            <StatusIndicator status={status} label="" />
            <Badge content={role} size="sm" variant="outline" />
          </Horizontal>
        ))}
      <Pagination
        currentPage={page}
        totalPages={2}
        onPageChange={setPage}
        showPageInfo={false}
        size="sm"
      />
    </Vertical>
  );
}

function Verify() {
  const [done, setDone] = useState(false);
  return (
    <Vertical gap={12}>
      <OTPInput
        aria-label="Verification code"
        length={4}
        gap={8}
        onChange={() => setDone(false)}
        onComplete={() => setDone(true)}
      />
      <Text fontSize={13} color="color-gray-600" role="status">
        {done ? 'Code complete' : 'Type or paste four digits'}
      </Text>
    </Vertical>
  );
}

function Review() {
  const [applied, setApplied] = useState('');
  return (
    <Vertical gap={8}>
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
        onApply={({ variantId }) => setApplied(`Applied: ${variantId}`)}
        onKeep={() => setApplied('Original kept')}
      />
      <span className="s-sr" role="status">
        {applied}
      </span>
    </Vertical>
  );
}

const Storage = () => (
  <Horizontal gap={16} alignItems="center">
    <ProgressBar
      shape="circle"
      value={72}
      size={76}
      showLabel
      aria-label="Storage used"
    />
    <Text fontSize={14}>36 of 50 GB used by three projects.</Text>
  </Horizontal>
);

/** Rendered with the page, not after it: this is what the library looks like. */
export function HeroWall() {
  return (
    <ThemeStage label="Live components. Click anything, or change their theme.">
      <div className="s-wall">
        <Tile title="Sales" uses={['Chart', 'Tabs']} area="sales">
          <Sales />
        </Tile>
        <Tile
          title="Invite a teammate"
          uses={['TextField', 'Select', 'Checkbox', 'Button']}
          area="invite"
        >
          <Invite />
        </Tile>
        <Tile
          title="Review an AI edit"
          uses={['BeforeAfterCompare']}
          area="review"
        >
          <Review />
        </Tile>
        <Tile
          title="Notifications"
          uses={['Switch', 'ToggleGroup', 'Slider']}
          area="prefs"
        >
          <Preferences />
        </Tile>
        <Tile
          title="Team"
          uses={['Avatar', 'StatusIndicator', 'Badge', 'Pagination']}
          area="team"
        >
          <Team />
        </Tile>
        <Tile title="Confirm it is you" uses={['OTPInput']} area="verify">
          <Verify />
        </Tile>
        <Tile title="Storage" uses={['ProgressBar']} area="storage">
          <Storage />
        </Tile>
      </div>
    </ThemeStage>
  );
}
