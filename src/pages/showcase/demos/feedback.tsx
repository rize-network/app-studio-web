import React, { useState } from 'react';
import { Horizontal, Text, Vertical, View } from 'app-studio';
import { Alert } from 'src/components/Alert/Alert';
import { Button } from 'src/components/Button/Button';
import { CookieConsent } from 'src/components/CookieConsent/CookieConsent';
import { DataState } from 'src/components/DataState/DataState';
import type { DataStateQuery } from 'src/components/DataState/DataState/DataState.type';
import { Selector } from 'src/components/Form/Selector/Selector';
import { Slider } from 'src/components/Slider/Slider';
import { Loader } from 'src/components/Loader/Loader';
import { MessageLayout, showMessage } from 'src/components/Message/Message';
import { ProgressBar } from 'src/components/ProgressBar/ProgressBar';
import { StatePanel } from 'src/components/StatePanel/StatePanel';
import { Toast } from 'src/components/Toast/Toast';

const ToastDemo = () => (
  <>
    <Horizontal gap={8} flexWrap="wrap" justifyContent="center">
      <Button
        isAuto
        size="sm"
        onClick={() => Toast.success('Saved', 'Your changes are live.')}
      >
        Success
      </Button>
      <Button
        isAuto
        size="sm"
        variant="outline"
        onClick={() => Toast.error('Not sent', 'Check your connection.')}
      >
        Error
      </Button>
      <Button
        isAuto
        size="sm"
        variant="outline"
        onClick={() => Toast.info('Update ready', 'Restart when you like.')}
      >
        Info
      </Button>
    </Horizontal>
    <Toast.Container position="bottom-right" />
  </>
);

const AlertDemo = () => (
  <Vertical gap={8} width="100%" maxWidth={320}>
    <Alert variant="success" title="Domain verified" />
    <Alert
      variant="warning"
      title="Card expires soon"
      description="Update it before 1 February."
    />
  </Vertical>
);

const MessageDemo = () => (
  <>
    <Button
      isAuto
      variant="outline"
      onClick={() =>
        showMessage('info', 'Maintenance tonight', 'From 23:00 to 23:20')
      }
    >
      Show a message
    </Button>
    <MessageLayout />
  </>
);

function ProgressBarDemo() {
  const [value, setValue] = useState(68);
  return (
    <Vertical gap={16} width="100%" maxWidth={260} alignItems="center">
      <ProgressBar shape="circle" value={value} size={72} showLabel />
      <ProgressBar value={value} width="100%" aria-label="Upload" />
      <Slider ariaLabel="Progress" value={value} onChange={setValue} />
    </Vertical>
  );
}

const LoaderDemo = () => (
  <Horizontal gap={28} alignItems="center">
    <Loader size="lg" loaderColor="theme-primary" />
    <Loader type="dotted" size="lg" loaderColor="theme-primary" />
    <Loader type="quarter" size="lg" loaderColor="theme-primary" />
  </Horizontal>
);

type Note = { id: string; title: string };
function DataStateDemo() {
  const [state, setState] = useState('success');
  const reload = () => setState('success');
  const query: DataStateQuery<Note[]> =
    state === 'loading'
      ? { status: 'loading', reload }
      : state === 'error'
      ? { status: 'error', error: { status: 500 }, reload }
      : {
          status: 'success',
          data: state === 'empty' ? [] : [{ id: '1', title: 'Buy milk' }],
          reload,
        };
  return (
    <Vertical gap={12} width="100%">
      <Selector
        size="sm"
        aria-label="Query state"
        value={state}
        onChange={(value: string) => setState(value)}
        options={['loading', 'error', 'empty', 'success'].map((value) => ({
          value,
          label:
            value === 'success'
              ? 'Data'
              : value[0].toUpperCase() + value.slice(1),
        }))}
      />
      <View minHeight={130}>
        <DataState
          query={query}
          isEmpty={(notes) => notes.length === 0}
          empty={{ title: 'No notes yet' }}
        >
          {(notes) =>
            notes.map((note) => (
              <Text key={note.id} padding={12} textAlign="center">
                {note.title}
              </Text>
            ))
          }
        </DataState>
      </View>
    </Vertical>
  );
}

const StatePanelDemo = () => (
  <StatePanel
    state="empty"
    title="No invoices yet"
    description="The first one takes a minute."
    action={
      <Button isAuto size="sm">
        New invoice
      </Button>
    }
  />
);

function CookieConsentDemo() {
  const [shown, setShown] = useState(false);
  return (
    <>
      <Button isAuto variant="outline" onClick={() => setShown(true)}>
        Show the banner
      </Button>
      {shown && (
        <CookieConsent
          title="Cookies on this site"
          description="Only the ones needed to keep you signed in, unless you accept more."
          acceptButtonText="Accept"
          customizeButtonText="Decline"
          cookieExpiration={0}
          onAccept={() => setShown(false)}
          onCustomize={() => setShown(false)}
        />
      )}
    </>
  );
}

export const demos: Record<string, React.ComponentType> = {
  Toast: ToastDemo,
  Alert: AlertDemo,
  Message: MessageDemo,
  ProgressBar: ProgressBarDemo,
  Loader: LoaderDemo,
  DataState: DataStateDemo,
  StatePanel: StatePanelDemo,
  CookieConsent: CookieConsentDemo,
};
