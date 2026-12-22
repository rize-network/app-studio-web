import React, { useState } from 'react';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { Bell, Home, Inbox, Settings, User } from 'lucide-react';
import { Accordion } from 'src/components/Accordion/Accordion';
import { Button } from 'src/components/Button/Button';
import { Menubar } from 'src/components/Menubar/Menubar';
import { NavigationMenu } from 'src/components/NavigationMenu/NavigationMenu';
import { Pagination } from 'src/components/Pagination/Pagination';
import { Router, useHistory } from 'src/components/Router';
import { Sidebar } from 'src/components/Sidebar/Sidebar';
import { Tabs } from 'src/components/Tabs/Tabs';

const TabsDemo = () => (
  <View width="100%" maxWidth={440}>
    <Tabs
      defaultValue="activity"
      tabs={[
        {
          title: 'Overview',
          value: 'overview',
          content: (
            <Text paddingTop={12}>Three projects, two due this week.</Text>
          ),
        },
        {
          title: 'Activity',
          value: 'activity',
          content: (
            <Text paddingTop={12}>
              Grace merged “Resize handles” an hour ago.
            </Text>
          ),
        },
        {
          title: 'Members',
          value: 'members',
          content: <Text paddingTop={12}>Ada, Grace, and four others.</Text>,
        },
      ]}
    />
  </View>
);

const NavigationMenuDemo = () => (
  <View width="100%" maxWidth={240}>
    <NavigationMenu
      defaultActiveItemId="inbox"
      defaultExpandedItemIds={['settings']}
      items={[
        { id: 'inbox', label: 'Inbox', icon: <Inbox size={17} /> },
        {
          id: 'settings',
          label: 'Settings',
          icon: <Settings size={17} />,
          items: [
            { id: 'profile', label: 'Profile' },
            { id: 'billing', label: 'Billing' },
          ],
        },
      ]}
    />
  </View>
);

const MenubarDemo = () => (
  <Menubar
    items={[
      {
        id: 'file',
        label: 'File',
        items: [
          { id: 'new', label: 'New' },
          { id: 'open', label: 'Open…' },
          { id: 'save', label: 'Save' },
        ],
      },
      {
        id: 'edit',
        label: 'Edit',
        items: [
          { id: 'undo', label: 'Undo' },
          { id: 'redo', label: 'Redo' },
        ],
      },
      {
        id: 'view',
        label: 'View',
        items: [
          { id: 'zoom-in', label: 'Zoom in' },
          { id: 'zoom-out', label: 'Zoom out' },
        ],
      },
    ]}
  />
);

function SidebarDemo() {
  const [active, setActive] = useState('Home');
  return (
    <Horizontal
      width="100%"
      height={230}
      borderWidth={1}
      borderStyle="solid"
      borderColor="color-gray-200"
      borderRadius={10}
      overflow="hidden"
    >
      <Sidebar
        defaultExpanded
        fixed={false}
        expandedWidth={180}
        collapsedWidth={64}
        breakpoint={0}
        ariaLabel="Demo sidebar"
      >
        <Sidebar.Header>
          <Text fontWeight="700">Atlas</Text>
        </Sidebar.Header>
        <Sidebar.Content>
          <Vertical gap={4}>
            {(
              [
                ['Home', Home],
                ['Alerts', Bell],
                ['Account', User],
              ] as const
            ).map(([label, Glyph]) => (
              <Sidebar.Item
                key={label}
                icon={<Glyph size={17} />}
                label={label}
                isActive={active === label}
                onClick={() => setActive(label)}
              />
            ))}
          </Vertical>
        </Sidebar.Content>
      </Sidebar>
      <Vertical flex={1} padding={18} gap={6} minWidth={0}>
        <Text fontWeight="700">{active}</Text>
        <Text fontSize={13} color="color-gray-600">
          Collapse the menu with its arrow.
        </Text>
      </Vertical>
    </Horizontal>
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(3);
  return (
    <Pagination
      currentPage={page}
      totalPages={9}
      onPageChange={setPage}
      maxPageButtons={5}
      showPageInfo={false}
    />
  );
}

const AccordionDemo = () => (
  <View width="100%" maxWidth={320}>
    <Accordion type="single" defaultValue="own" collapsible>
      {(
        [
          ['own', 'Can I edit the source?', 'Yes. Install it as files.'],
          ['npm', 'Can I stay on npm?', 'Yes, and mix the two.'],
        ] as const
      ).map(([value, question, answer]) => (
        <Accordion.Item value={value} key={value}>
          <Accordion.Trigger>
            <Text fontWeight="600" fontSize={14}>
              {question}
            </Text>
          </Accordion.Trigger>
          <Accordion.Content>
            <Text fontSize={14}>{answer}</Text>
          </Accordion.Content>
        </Accordion.Item>
      ))}
    </Accordion>
  </View>
);

const FirstScreen = () => {
  const { push } = useHistory();
  return (
    <Vertical gap={12} padding={16} alignItems="flex-start">
      <Text fontWeight="700">Orders</Text>
      <Button isAuto size="sm" onClick={() => push('/orders/42')}>
        Open order 42
      </Button>
    </Vertical>
  );
};
const SecondScreen = ({ id }: { id?: string }) => {
  const { back } = useHistory();
  return (
    <Vertical gap={12} padding={16} alignItems="flex-start">
      <Text fontWeight="700">Order {id}</Text>
      <Button isAuto size="sm" variant="outline" onClick={() => back()}>
        Back
      </Button>
    </Vertical>
  );
};
const RouterDemo = () => (
  <View
    width={220}
    height={120}
    borderWidth={1}
    borderStyle="solid"
    borderColor="color-gray-200"
    borderRadius={12}
    overflow="hidden"
  >
    <Router
      initialPath="/orders"
      routes={{ '/orders': FirstScreen, '/orders/:id': SecondScreen }}
    />
  </View>
);

export const demos: Record<string, React.ComponentType> = {
  Tabs: TabsDemo,
  NavigationMenu: NavigationMenuDemo,
  Menubar: MenubarDemo,
  Sidebar: SidebarDemo,
  Pagination: PaginationDemo,
  Accordion: AccordionDemo,
  Router: RouterDemo,
};
