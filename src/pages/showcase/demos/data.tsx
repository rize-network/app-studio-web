import React, { useEffect, useState } from 'react';
import { Center, Horizontal, Text, Vertical, View } from 'app-studio';
import { Check, FileText } from 'lucide-react';
import { Avatar } from 'src/components/Avatar/Avatar';
import { Badge } from 'src/components/Badge/Badge';
import { Button } from 'src/components/Button/Button';
import { Carousel } from 'src/components/Carousel/Carousel';
import { Chart } from 'src/components/Chart/Chart';
import { FileSVG } from 'src/components/File/File';
import { Selector } from 'src/components/Form/Selector/Selector';
import {
  HomeIcon,
  NotificationIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from 'src/components/Icon/Icon';
import { Markdown } from 'src/components/Markdown/Markdown';
import { StatusIndicator } from 'src/components/StatusIndicator/StatusIndicator';
import { Table } from 'src/components/Table/Table';
import { dayScene, duskScene, nightScene } from './artwork';

const signups = {
  labels: ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  series: [
    { name: 'Web', data: [42, 51, 48, 66, 72, 89] },
    { name: 'Mobile', data: [18, 24, 31, 38, 52, 61] },
  ],
};
const share = [
  { label: 'Web', value: 58 },
  { label: 'iOS', value: 27 },
  { label: 'Android', value: 15 },
];

function ChartDemo() {
  const [type, setType] = useState<string>('bar');
  return (
    <Vertical width="100%" gap={12}>
      <Selector
        aria-label="Chart type"
        size="sm"
        value={type}
        onChange={(value: string) => setType(value)}
        options={[
          { label: 'Bar', value: 'bar' },
          { label: 'Line', value: 'line' },
          { label: 'Area', value: 'area' },
          { label: 'Donut', value: 'donut' },
        ]}
      />
      <Chart
        key={type}
        type={type as 'bar' | 'line' | 'area' | 'donut'}
        height={190}
        {...(type === 'donut' ? { dataPoints: share } : { data: signups })}
      />
    </Vertical>
  );
}

const orders = [
  ['#1042', 'Ada Lovelace', 'Paid', '€240'],
  ['#1041', 'Grace Hopper', 'Pending', '€96'],
  ['#1040', 'Alan Turing', 'Paid', '€410'],
];
const TableDemo = () => (
  <Table.Container>
    <Table>
      <Table.Head>
        <Table.Row>
          {['Order', 'Customer', 'Status', 'Total'].map((title) => (
            <Table.HeadCell key={title}>{title}</Table.HeadCell>
          ))}
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {orders.map(([id, customer, status, total]) => (
          <Table.Row key={id}>
            <Table.Cell>{id}</Table.Cell>
            <Table.Cell>{customer}</Table.Cell>
            <Table.Cell>
              <Badge
                content={status}
                size="sm"
                backgroundColor={
                  status === 'Paid' ? 'color-green-100' : 'color-amber-100'
                }
                color={
                  status === 'Paid' ? 'color-green-900' : 'color-amber-900'
                }
              />
            </Table.Cell>
            <Table.Cell>{total}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  </Table.Container>
);

const AvatarDemo = () => (
  <Horizontal gap={12} alignItems="center">
    <Avatar src={duskScene} fallback="AL" size="lg" />
    <Avatar src="" fallback="GH" size="md" />
    <Avatar src="" fallback="AT" size="sm" />
  </Horizontal>
);

const BadgeDemo = () => (
  <Horizontal gap={8} flexWrap="wrap" justifyContent="center">
    <Badge content="New" />
    <Badge content="Beta" variant="outline" />
    <Badge content="Live" icon={<Check size={13} />} shape="pill" />
    <Badge content="Draft" variant="ghost" />
  </Horizontal>
);

const CarouselDemo = () => (
  <View
    width="100%"
    maxWidth={300}
    height={180}
    borderRadius={10}
    overflow="hidden"
  >
    <Carousel infinite>
      {[
        ['Day', dayScene],
        ['Dusk', duskScene],
        ['Night', nightScene],
      ].map(([name, src]) => (
        <img
          key={name}
          src={src}
          alt={`A valley, ${name.toLowerCase()}`}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ))}
    </Carousel>
  </View>
);

const answer = `**Three things changed** this week:

- Charts fit their container
- Handles move with the *arrow keys*
- \`Selector\` can be controlled`;

function MarkdownDemo() {
  const [run, setRun] = useState(0);
  return (
    <Vertical gap={10} width="100%" maxWidth={300} minHeight={170}>
      <Markdown key={run} value={answer} typing={{ charsPerTick: 2 }} />
      <Button
        isAuto
        size="sm"
        variant="ghost"
        alignSelf="flex-start"
        onClick={() => setRun(run + 1)}
      >
        Stream again
      </Button>
    </Vertical>
  );
}

const IconDemo = () => (
  <Horizontal gap={16} alignItems="center" color="theme-primary">
    <HomeIcon size={24} />
    <SearchIcon size={24} />
    <NotificationIcon size={24} />
    <UserIcon size={24} />
    <SettingsIcon size={24} />
  </Horizontal>
);

const FileDemo = () => (
  <Horizontal gap={18} alignItems="center">
    <FileSVG src="/favicon.svg" widthHeight={44} color="theme-primary" />
    <Center
      widthHeight={52}
      borderRadius={10}
      backgroundColor="color-blue-100"
      color="color-blue-900"
    >
      <FileText size={24} />
    </Center>
  </Horizontal>
);

const TextDemo = () => (
  <Vertical gap={4}>
    <Text fontSize={24} fontWeight="800" letterSpacing="-0.02em">
      Typed type.
    </Text>
    <Text color="color-gray-600">Every CSS property is a prop.</Text>
    <Text color="theme-primary" fontWeight="600" fontSize={14}>
      color=&quot;theme-primary&quot;
    </Text>
  </Vertical>
);

function StatusIndicatorDemo() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const timer = window.setInterval(() => setOnline((value) => !value), 3200);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <Vertical gap={10}>
      <StatusIndicator status="success" label="API" pulse />
      <StatusIndicator
        status={online ? 'success' : 'warning'}
        label={online ? 'Webhooks' : 'Webhooks, retrying'}
        pulse
      />
      <StatusIndicator status="error" label="Legacy import" />
    </Vertical>
  );
}

export const demos: Record<string, React.ComponentType> = {
  Chart: ChartDemo,
  Table: TableDemo,
  Avatar: AvatarDemo,
  Badge: BadgeDemo,
  Carousel: CarouselDemo,
  Markdown: MarkdownDemo,
  Icon: IconDemo,
  File: FileDemo,
  Text: TextDemo,
  StatusIndicator: StatusIndicatorDemo,
};
