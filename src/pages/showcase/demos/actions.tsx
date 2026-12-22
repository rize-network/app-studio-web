import React, { useState } from 'react';
import { Horizontal, Text, Vertical } from 'app-studio';
import { ArrowRight, Bold, Italic, Pin, Underline } from 'lucide-react';
import { Button } from 'src/components/Button/Button';
import { Link } from 'src/components/Link/Link';
import { ShareButton } from 'src/components/ShareButton/ShareButton';
import { Toggle } from 'src/components/Toggle/Toggle';
import { ToggleGroup } from 'src/components/ToggleGroup/ToggleGroup';

function ButtonDemo() {
  const [loading, setLoading] = useState(false);
  const save = () => {
    setLoading(true);
    window.setTimeout(() => setLoading(false), 1400);
  };
  return (
    <Vertical gap={14} alignItems="center">
      <Horizontal gap={10} flexWrap="wrap" justifyContent="center">
        <Button
          isAuto
          isLoading={loading}
          onClick={save}
          rightIcon={<ArrowRight size={16} />}
        >
          Save changes
        </Button>
        <Button isAuto variant="outline">
          Outline
        </Button>
        <Button isAuto variant="subtle">
          Subtle
        </Button>
        <Button isAuto variant="ghost">
          Ghost
        </Button>
      </Horizontal>
      <Horizontal
        gap={10}
        flexWrap="wrap"
        alignItems="center"
        justifyContent="center"
      >
        <Button isAuto size="sm" color="theme-success">
          Approve
        </Button>
        <Button isAuto size="sm" color="theme-error" shape="pill">
          Delete
        </Button>
        <Button isAuto size="sm" isDisabled>
          Disabled
        </Button>
      </Horizontal>
    </Vertical>
  );
}

function ToggleDemo() {
  const [pinned, setPinned] = useState(true);
  return (
    <Vertical gap={10} alignItems="center">
      <Toggle isToggled={pinned} onToggle={setPinned} aria-label="Pin the note">
        <Pin size={16} />
        <Text marginLeft={8} fontSize={14}>
          Pin
        </Text>
      </Toggle>
      <Text fontSize={13} color="color-gray-600">
        {pinned ? 'Pinned to the top' : 'Not pinned'}
      </Text>
    </Vertical>
  );
}

const ToggleGroupDemo = () => (
  <ToggleGroup
    items={[
      { id: 'bold', value: <Bold size={16} aria-label="Bold" /> },
      { id: 'italic', value: <Italic size={16} aria-label="Italic" /> },
      {
        id: 'underline',
        value: <Underline size={16} aria-label="Underline" />,
      },
    ]}
  />
);

const ShareButtonDemo = () => (
  <ShareButton
    isAuto
    variant="outline"
    label="Share"
    shareData={{ title: 'App Studio', url: 'https://app-studio-6167b.web.app' }}
  />
);

const LinkDemo = () => (
  <Vertical gap={8} alignItems="center">
    <Link to="/docs/Link">An internal link</Link>
    <Link
      to="https://github.com/rize-network/app-studio-components"
      isExternal
      underline="underline"
    >
      An external link
    </Link>
  </Vertical>
);

export const demos: Record<string, React.ComponentType> = {
  Button: ButtonDemo,
  Toggle: ToggleDemo,
  ToggleGroup: ToggleGroupDemo,
  ShareButton: ShareButtonDemo,
  Link: LinkDemo,
};
