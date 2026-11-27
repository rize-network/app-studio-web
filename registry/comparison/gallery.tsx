import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Avatar } from '@app-studio/components/avatar';
import { Button } from '@app-studio/components/button';
import { Checkbox } from '@app-studio/components/checkbox';
import { Modal } from '@app-studio/components/modal';
import { Tabs } from '@app-studio/components/tabs';
import { DesignSystemProvider } from '@app-studio/components/theme';

const avatarImage =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAFElEQVR4nGNU89/IgA0wYRUdtBIA6eEBNgUPvVIAAAAASUVORK5CYII=';

function Gallery() {
  const [dark, setDark] = useState(false);
  const [updates, setUpdates] = useState(false);
  const [validAvatar, setValidAvatar] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const mode = dark ? 'dark' : 'light';
  const closeReview = () => setReviewOpen(false);

  return (
    <DesignSystemProvider mode={mode}>
      <main
        className={mode}
        style={{
          backgroundColor: 'var(--theme-canvas)',
          color: 'var(--theme-text)',
          fontFamily: 'system-ui, sans-serif',
          margin: 'auto',
          maxWidth: 400,
          padding: 20,
        }}
      >
        <h1>Pilot components</h1>
        <label>
          <input
            type="checkbox"
            checked={dark}
            onChange={(event) => setDark(event.target.checked)}
          />
          Dark theme
        </label>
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
            { value: 'details', label: 'Details', content: 'Account details' },
            {
              value: 'activity',
              label: 'Activity',
              content: 'Recent activity',
            },
          ]}
        />
        <div role="img" aria-label="Account avatar">
          <Avatar
            src={validAvatar ? avatarImage : 'data:image/png;base64,broken'}
            fallback="AS"
          />
        </div>
        <Button onClick={() => setValidAvatar(true)}>Load avatar</Button>
        <Button onClick={() => setReviewOpen(true)}>Review settings</Button>
        <Modal>
          <Modal.Overlay
            isOpen={reviewOpen}
            onClose={closeReview}
            aria-labelledby="review-title"
          >
            <Modal.Container>
              <Modal.Header
                closeButtonLabel="Close review"
                onClose={closeReview}
              >
                <h2 id="review-title">Review changes</h2>
              </Modal.Header>
              <Modal.Body>Review these settings before closing.</Modal.Body>
              <Modal.Footer>
                <Button onClick={closeReview}>Done</Button>
              </Modal.Footer>
            </Modal.Container>
          </Modal.Overlay>
        </Modal>
      </main>
    </DesignSystemProvider>
  );
}

createRoot(document.getElementById('root')!).render(<Gallery />);
