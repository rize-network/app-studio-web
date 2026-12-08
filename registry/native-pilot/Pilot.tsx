import React, { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

interface PilotProps {
  Provider: React.ComponentType<{
    mode: 'light' | 'dark';
    children: React.ReactNode;
  }>;
  SignIn: React.ComponentType<{ onSubmit: () => Promise<void> }>;
  SettingsPanel: React.ComponentType<{
    appearance: string;
    onAppearanceChange: (value: string) => void;
    notifications: boolean;
    onNotificationsChange: (value: boolean) => void;
    reminders?: {
      enabled: boolean;
      onChange: (value: boolean) => void;
    };
  }>;
  Components?: React.ComponentType;
  initialScreen?: Screen;
}

const screens = [
  { id: 'sign-in', label: 'Sign-in screen' },
  { id: 'settings', label: 'Settings screen' },
  { id: 'components', label: 'Components screen' },
] as const;

type Screen = (typeof screens)[number]['id'];

export function Pilot({
  Provider,
  SignIn,
  SettingsPanel,
  Components,
  initialScreen,
}: PilotProps) {
  const [appearance, setAppearance] = useState('light');
  const [notifications, setNotifications] = useState(false);
  const [reminders, setReminders] = useState(false);
  const [screen, setScreen] = useState<Screen>(() => {
    const start = initialScreen ?? process.env.EXPO_PUBLIC_PILOT_START;
    if (start === 'components' && Components) return start;
    return start === 'settings' ? start : 'sign-in';
  });
  useEffect(() => {
    function navigate(url: string | null) {
      const next = screens.find(({ id }) => url === `app-studio-pilot://${id}`);
      if (next && (next.id !== 'components' || Components)) setScreen(next.id);
    }
    void Linking.getInitialURL().then(navigate);
    const handler = Linking.addEventListener('url', ({ url }) => navigate(url));
    return () => handler.remove();
  }, [Components]);
  const systemMode = useColorScheme();
  const dark =
    appearance === 'dark' || (appearance === 'system' && systemMode === 'dark');
  const text = { color: dark ? '#fff' : '#141414' };
  return (
    <SafeAreaProvider>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <SafeAreaView
        style={[styles.root, { backgroundColor: dark ? '#151515' : '#f5f5f5' }]}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text accessibilityRole="header" style={[styles.title, text]}>
            App Studio pilot · {Platform.OS}
          </Text>
          <View style={styles.navigation}>
            {screens
              .filter(({ id }) => id !== 'components' || Components)
              .map(({ id, label }) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: screen === id }}
                  key={id}
                  onPress={() => setScreen(id)}
                  style={styles.tab}
                >
                  <Text style={text}>{label}</Text>
                </Pressable>
              ))}
          </View>
          <Provider mode={dark ? 'dark' : 'light'}>
            {screen === 'sign-in' ? (
              <SignIn
                onSubmit={async () => {
                  await new Promise((done) => setTimeout(done, 600));
                  throw new Error('Demo rejection');
                }}
              />
            ) : screen === 'components' && Components ? (
              <Components />
            ) : (
              <SettingsPanel
                appearance={appearance}
                notifications={notifications}
                onAppearanceChange={setAppearance}
                onNotificationsChange={setNotifications}
                reminders={
                  process.env.EXPO_PUBLIC_PILOT_REMINDERS === '1'
                    ? { enabled: reminders, onChange: setReminders }
                    : undefined
                }
              />
            )}
          </Provider>
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 20, gap: 16 },
  title: { fontWeight: 'bold', fontSize: 22 },
  navigation: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tab: { padding: 12, borderRadius: 8, borderColor: '#777', borderWidth: 1 },
});
