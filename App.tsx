import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, NavigationContainer, type InitialState } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import * as Linking from 'expo-linking';
import AppNavigator from './src/navigation/AppNavigator';
import { linking } from './src/navigation/linking';
import type { RootStackParamList } from './src/navigation/types';
import { asyncStoragePersister, queryClient } from './src/api/queryClient';
import { configureNotificationHandler, ensureAndroidChannel } from './src/notifications/notifications';
import { getAuthToken } from './src/services/secureStorage';
import { useSettingsStore } from './src/store/useSettingsStore';
import { useTheme } from './src/theme/useTheme';
import { getDb, countExpenses, insertExpense } from './src/db/database';
import { generateMockExpenses } from './src/db/seed';

configureNotificationHandler();

const NAV_STATE_KEY = '@navigation_state_v1';

export default function App() {
  const c = useTheme();
  const theme = useSettingsStore((s) => s.theme);
  const [ready, setReady] = useState(false);
  const [initialRoute, setInitialRoute] = useState<keyof RootStackParamList>('Login');
  const [initialState, setInitialState] = useState<InitialState | undefined>();

  useEffect(() => {
    (async () => {
      try {
        await ensureAndroidChannel();
        await getDb();
        await useSettingsStore.persist.rehydrate();
        const { rememberMe, seeded, markSeeded } = useSettingsStore.getState();
        if (!seeded && (await countExpenses()) === 0) {
          for (const e of generateMockExpenses()) await insertExpense(e);
          markSeeded();
        }
        const token = await getAuthToken();
        const loggedIn = rememberMe && !!token;
        setInitialRoute(loggedIn ? 'Main' : 'Login');
        // Лаб 2: відновлення стеку навігації після перезапуску (якщо не відкрито через deep link)
        const deepLink = await Linking.getInitialURL();
        if (loggedIn && !deepLink) {
          const saved = await AsyncStorage.getItem(NAV_STATE_KEY);
          if (saved) setInitialState(JSON.parse(saved));
        }
      } finally {
        setReady(true);
      }
    })();
  }, []);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background }}>
        <ActivityIndicator color={c.primary} size="large" />
      </View>
    );
  }

  const navTheme = theme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={{ persister: asyncStoragePersister }}>
          <NavigationContainer
            linking={linking}
            theme={{ ...navTheme, colors: { ...navTheme.colors, background: c.background, card: c.surface, primary: c.primary, text: c.text, border: c.outline } }}
            initialState={initialState}
            onStateChange={(state) => {
              AsyncStorage.setItem(NAV_STATE_KEY, JSON.stringify(state)).catch(() => undefined);
            }}
          >
            <AppNavigator initialRouteName={initialRoute} />
          </NavigationContainer>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
    </GestureHandlerRootView>
  );
}
