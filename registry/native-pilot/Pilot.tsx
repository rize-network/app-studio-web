import React, { useEffect, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
  }>;
}

export function Pilot({ Provider, SignIn, SettingsPanel }: PilotProps) {
  const [appearance, setAppearance] = useState('light');
  const [notifications, setNotifications] = useState(false);
  const [screen, setScreen] = useState(
    process.env.EXPO_PUBLIC_PILOT_START === 'settings' ? 'settings' : 'sign-in'
  );
  useEffect(() => {
    function navigate(url: string | null) {
      if (url === 'app-studio-pilot://settings') setScreen('settings');
      if (url === 'app-studio-pilot://sign-in') setScreen('sign-in');
    }
    void Linking.getInitialURL().then(navigate);
    const handler = Linking.addEventListener('url', ({ url }) => navigate(url));
    return () => handler.remove();
  }, []);
  const dark = appearance === 'dark';
  const text = { color: dark ? '#fff' : '#141414' };
  return (
    <SafeAreaProvider>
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
            {['sign-in', 'settings'].map((value) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: screen === value }}
                key={value}
                onPress={() => setScreen(value)}
                style={styles.tab}
              >
                <Text style={text}>
                  {value === 'sign-in' ? 'Sign-in screen' : 'Settings screen'}
                </Text>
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
            ) : (
              <SettingsPanel
                appearance={appearance}
                notifications={notifications}
                onAppearanceChange={setAppearance}
                onNotificationsChange={setNotifications}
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
  navigation: { flexDirection: 'row', gap: 12 },
  tab: { padding: 12, borderRadius: 8, borderColor: '#777', borderWidth: 1 },
});
