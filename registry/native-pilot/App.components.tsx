import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { Horizontal, Text, Vertical } from 'app-studio';
import { Avatar } from '@app-studio/components/avatar';
import { Checkbox } from '@app-studio/components/checkbox';
import { Modal } from '@app-studio/components/modal';
import { SettingsPanel } from '@app-studio/components/settings-panel';
import { SignIn } from '@app-studio/components/sign-in';
import { Tabs } from '@app-studio/components/tabs';
import { DesignSystemProvider } from '@app-studio/components/theme';
import { Pilot } from './Pilot';

// An 8 × 8 opaque image keeps the failure and recovery steps independent of the network.
const avatarImage =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGNU89/IgA0wYRUdtBIA6eEBNgUPvVIAAAAASUVORK5CYII=';

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{ padding: 12 }}
    >
      <Text color="theme-primary" fontWeight={600}>
        {label}
      </Text>
    </Pressable>
  );
}

function Components() {
  const [updates, setUpdates] = useState(false);
  const [validAvatar, setValidAvatar] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  return (
    <Vertical gap={16} paddingBottom={16}>
      <Checkbox
        label="Product updates"
        isChecked={updates}
        onChange={setUpdates}
      />
      <Checkbox label="Required notices" isChecked isDisabled />
      <Checkbox label="Select all reports" isIndeterminate />
      <Tabs
        aria-label="Account views"
        defaultValue="details"
        views={{ container: { height: 'auto' }, content: { height: 'auto' } }}
        tabs={[
          {
            value: 'details',
            label: 'Details',
            content: <Text color="theme-text">Account details</Text>,
          },
          {
            value: 'activity',
            label: 'Activity',
            content: <Text color="theme-text">Recent activity</Text>,
          },
        ]}
      />
      <Horizontal alignItems="center" gap={12}>
        <Avatar
          src={validAvatar ? avatarImage : 'data:image/png;base64,broken'}
          fallback="AS"
        />
        <Action label="Load avatar" onPress={() => setValidAvatar(true)} />
      </Horizontal>
      <Action label="Review settings" onPress={() => setReviewOpen(true)} />
      <Modal>
        <Modal.Overlay isOpen={reviewOpen} onClose={() => setReviewOpen(false)}>
          <Modal.Container>
            <Modal.Header
              closeButtonLabel="Close review"
              onClose={() => setReviewOpen(false)}
            >
              <Text accessibilityRole="header" color="theme-text">
                Review changes
              </Text>
            </Modal.Header>
            <Modal.Body>
              <Text color="theme-text">
                Review these settings before closing.
              </Text>
            </Modal.Body>
          </Modal.Container>
        </Modal.Overlay>
      </Modal>
    </Vertical>
  );
}

export default function App() {
  return (
    <Pilot
      Provider={DesignSystemProvider}
      SignIn={SignIn}
      SettingsPanel={SettingsPanel}
      Components={Components}
    />
  );
}
