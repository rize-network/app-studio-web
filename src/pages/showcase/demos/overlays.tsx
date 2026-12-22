import React, { useState } from 'react';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import {
  Copy,
  Download,
  FileText,
  Home,
  Pencil,
  Settings,
  Share2,
  Trash2,
  User,
} from 'lucide-react';
import { ActionSheet } from 'src/components/ActionSheet/ActionSheet';
import { Avatar } from 'src/components/Avatar/Avatar';
import { Button } from 'src/components/Button/Button';
import { Command } from 'src/components/Command/Command';
import { ContextMenu } from 'src/components/ContextMenu/ContextMenu';
import { Drawer } from 'src/components/Drawer/Drawer';
import { DropdownMenu } from 'src/components/DropdownMenu/DropdownMenu';
import { TextField } from 'src/components/Form/TextField/TextField';
import { HoverCard } from 'src/components/HoverCard/HoverCard';
import { Modal } from 'src/components/Modal/Modal';
import { Tooltip } from 'src/components/Tooltip/Tooltip';

const fileActions = [
  { id: 'rename', label: 'Rename', icon: <Pencil size={15} /> },
  { id: 'copy', label: 'Duplicate', icon: <Copy size={15} /> },
  {
    id: 'export',
    label: 'Export as',
    icon: <Download size={15} />,
    items: [
      { id: 'pdf', label: 'PDF' },
      { id: 'markdown', label: 'Markdown' },
    ],
  },
  { id: 'delete', label: 'Delete', icon: <Trash2 size={15} /> },
];

function ModalDemo() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button isAuto onClick={() => setOpen(true)}>
        Delete project
      </Button>
      <Modal.Overlay isOpen={open} onClose={close}>
        <Modal.Container>
          <Modal.Header onClose={close}>
            <Text fontWeight="700" fontSize={18}>
              Delete “Atlas”?
            </Text>
          </Modal.Header>
          <Modal.Body>
            <Text>
              Its 12 files go with it. You can restore them for 30 days.
            </Text>
          </Modal.Body>
          <Modal.Footer>
            <Button isAuto variant="outline" onClick={close}>
              Keep it
            </Button>
            <Button isAuto color="theme-error" onClick={close}>
              Delete
            </Button>
          </Modal.Footer>
        </Modal.Container>
      </Modal.Overlay>
    </>
  );
}

function DrawerDemo() {
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<'left' | 'right' | 'bottom'>('right');
  const close = () => setOpen(false);
  return (
    <>
      <Horizontal gap={8} flexWrap="wrap" justifyContent="center">
        {(['left', 'bottom', 'right'] as const).map((item) => (
          <Button
            key={item}
            isAuto
            size="sm"
            variant="outline"
            onClick={() => {
              setSide(item);
              setOpen(true);
            }}
          >
            {item[0].toUpperCase() + item.slice(1)}
          </Button>
        ))}
      </Horizontal>
      <Drawer isOpen={open} onClose={close} placement={side}>
        <Drawer.Header onClose={close}>
          <Text fontWeight="700">Edit profile</Text>
        </Drawer.Header>
        <Drawer.Body>
          <TextField label="Display name" defaultValue="Ada Lovelace" />
        </Drawer.Body>
        <Drawer.Footer>
          <Button isAuto onClick={close}>
            Save
          </Button>
        </Drawer.Footer>
      </Drawer>
    </>
  );
}

function ActionSheetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button isAuto variant="outline" onClick={() => setOpen(true)}>
        Photo options
      </Button>
      <ActionSheet
        isOpen={open}
        onOpenChange={setOpen}
        title="Photo"
        items={[
          { value: 'share', label: 'Share', icon: <Share2 size={18} /> },
          { value: 'save', label: 'Save', icon: <Download size={18} /> },
          {
            value: 'delete',
            label: 'Delete',
            icon: <Trash2 size={18} />,
            destructive: true,
          },
        ]}
      />
    </>
  );
}

const DropdownMenuDemo = () => (
  <DropdownMenu
    align="start"
    trigger={
      <Button isAuto variant="outline">
        File actions
      </Button>
    }
    items={fileActions}
  />
);

const ContextMenuDemo = () => (
  <ContextMenu items={fileActions}>
    <ContextMenu.Trigger>
      <Vertical
        width={210}
        height={96}
        gap={6}
        alignItems="center"
        justifyContent="center"
        borderWidth={1}
        borderStyle="dashed"
        borderColor="color-gray-400"
        borderRadius={10}
        color="color-gray-700"
      >
        <FileText size={20} />
        <Text fontSize={13}>Right-click this file</Text>
      </Vertical>
    </ContextMenu.Trigger>
    <ContextMenu.Content>
      {fileActions.map((item) => (
        <ContextMenu.Item key={item.id} item={item} />
      ))}
    </ContextMenu.Content>
  </ContextMenu>
);

const TooltipDemo = () => (
  <Tooltip content="Copies the link" position="top">
    <Button isAuto variant="outline" ariaLabel="Copy the link">
      <Copy size={16} />
    </Button>
  </Tooltip>
);

const HoverCardDemo = () => (
  <HoverCard openDelay={100}>
    <HoverCard.Trigger>
      <Text fontWeight="700" textDecoration="underline" cursor="pointer">
        @ada
      </Text>
    </HoverCard.Trigger>
    <HoverCard.Content side="top">
      <Horizontal gap={12} alignItems="center">
        <Avatar src="" fallback="AL" size="md" />
        <View>
          <Text fontWeight="700">Ada Lovelace</Text>
          <Text fontSize={13} color="color-gray-600">
            Wrote the first program.
          </Text>
        </View>
      </Horizontal>
    </HoverCard.Content>
  </HoverCard>
);

function CommandDemo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState('');
  return (
    <Vertical gap={10} alignItems="center">
      <Button isAuto variant="outline" onClick={() => setOpen(true)}>
        Open the palette
      </Button>
      <Text fontSize={13} color="color-gray-600" role="status">
        {last && `${last} opened`}
      </Text>
      <Command
        open={open}
        onOpenChange={setOpen}
        placeholder="Where to?"
        commands={[
          { name: 'Home', icon: <Home size={16} />, shortcut: '⌘H' },
          { name: 'Profile', icon: <User size={16} />, shortcut: '⌘P' },
          { name: 'Settings', icon: <Settings size={16} />, shortcut: '⌘,' },
        ].map((item) => ({
          ...item,
          id: item.name,
          onSelect: () => setLast(item.name),
        }))}
      />
    </Vertical>
  );
}

export const demos: Record<string, React.ComponentType> = {
  Modal: ModalDemo,
  Drawer: DrawerDemo,
  ActionSheet: ActionSheetDemo,
  DropdownMenu: DropdownMenuDemo,
  ContextMenu: ContextMenuDemo,
  Tooltip: TooltipDemo,
  HoverCard: HoverCardDemo,
  Command: CommandDemo,
};
