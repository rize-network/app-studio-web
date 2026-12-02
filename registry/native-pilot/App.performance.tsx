import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { SettingsPanel } from '@app-studio/components/settings-panel';
import { SignIn } from '@app-studio/components/sign-in';
import { DesignSystemProvider } from '@app-studio/components/theme';
import { Pilot } from './Pilot';

const entryStarted = performance.now();
const startedAtEpochMs = Date.now();
const steps = [
  'notifications-on',
  'dark',
  'light',
  'notifications-off',
] as const;
const cycles = 8;

type SettingsProps = React.ComponentProps<typeof SettingsPanel>;
type Step = (typeof steps)[number];
type Sample = {
  cycle: number;
  step: Step;
  reactCommitMs: number;
  nextJsFrameMs: number;
};

function matches(step: Step, appearance: string, notifications: boolean) {
  if (step === 'dark' || step === 'light') return appearance === step;
  return notifications === (step === 'notifications-on');
}

function MeasuredSettings(props: SettingsProps) {
  const {
    appearance,
    notifications,
    onAppearanceChange,
    onNotificationsChange,
  } = props;
  const [initialLayoutMs, setInitialLayoutMs] = useState<number>();
  const [index, setIndex] = useState(0);
  const pending = useRef<{ index: number; start: number } | null>(null);
  const samples = useRef<Sample[]>([]);
  const firstUpdateEpochMs = useRef<number | null>(null);
  const lastUpdateEpochMs = useRef<number | null>(null);

  useLayoutEffect(() => {
    const current = pending.current;
    const step = steps[index % steps.length];
    if (current?.index !== index || !matches(step, appearance, notifications)) {
      return;
    }
    const reactCommitMs = performance.now() - current.start;
    const frame = requestAnimationFrame(() => {
      pending.current = null;
      lastUpdateEpochMs.current = Date.now();
      samples.current.push({
        cycle: Math.floor(index / steps.length),
        step,
        reactCommitMs,
        nextJsFrameMs: performance.now() - current.start,
      });
      setIndex(index + 1);
    });
    return () => cancelAnimationFrame(frame);
  }, [appearance, notifications, index]);

  useEffect(() => {
    if (initialLayoutMs === undefined) return;
    if (index === cycles * steps.length) {
      const timer = setTimeout(() => {
        const file = new File(Paths.document, 'pilot-state-performance.json');
        file.create({ overwrite: true });
        file.write(
          JSON.stringify({
            distribution: process.env.EXPO_PUBLIC_PILOT_DISTRIBUTION,
            startedAtEpochMs,
            firstUpdateEpochMs: firstUpdateEpochMs.current,
            lastUpdateEpochMs: lastUpdateEpochMs.current,
            finishedAtEpochMs: Date.now(),
            initialSettingsLayoutMs: initialLayoutMs,
            samples: samples.current,
          })
        );
      }, 3500);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(
      () => {
        const step = steps[index % steps.length];
        firstUpdateEpochMs.current ??= Date.now();
        pending.current = { index, start: performance.now() };
        if (step === 'dark' || step === 'light') onAppearanceChange(step);
        else onNotificationsChange(step === 'notifications-on');
      },
      index === 0 ? 3500 : 320
    );
    return () => clearTimeout(timer);
  }, [index, initialLayoutMs, onAppearanceChange, onNotificationsChange]);

  return (
    <View
      onLayout={() => {
        if (initialLayoutMs === undefined) {
          setInitialLayoutMs(performance.now() - entryStarted);
        }
      }}
    >
      <SettingsPanel {...props} />
    </View>
  );
}

export default function App() {
  return (
    <Pilot
      Provider={DesignSystemProvider}
      SignIn={SignIn}
      SettingsPanel={MeasuredSettings}
      initialScreen="settings"
    />
  );
}
