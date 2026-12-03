import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LoginScreenProps } from '../navigation/types';
import { useUserStore } from '../store/useUserStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { hasPin, savePin, verifyPin } from '../services/secureStorage';
import { useTheme } from '../theme/useTheme';
import { PrimaryButton } from '../components/ui';
import { radius, spacing } from '../theme/colors';
import { useLifecycleLogger } from '../hooks/useLifecycleLogger';

export const LOGIN_DRAFT_KEY = '@login_draft';

export default function LoginScreen({ navigation }: LoginScreenProps) {
  useLifecycleLogger('Login');
  const c = useTheme();
  const { users, loadUsers, addUser } = useUserStore();
  const rememberMe = useSettingsStore((s) => s.rememberMe);
  const setRememberMe = useSettingsStore((s) => s.setRememberMe);

  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [pinExists, setPinExists] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showGreeting, setShowGreeting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadUsers();
    hasPin().then(setPinExists).catch(() => setPinExists(false));
    // Лаб 2: відновлення введеного імені після перезапуску
    AsyncStorage.getItem(LOGIN_DRAFT_KEY).then((draft) => draft && setUsername(draft));
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [loadUsers]);

  const onChangeName = (text: string) => {
    setUsername(text);
    setShowGreeting(false);
    AsyncStorage.setItem(LOGIN_DRAFT_KEY, text).catch(() => undefined);
  };

  const handleLogin = async () => {
    setError(null);
    const name = username.trim();
    if (!name) return setError("Введіть ваше ім'я");
    if (!/^\d{4,6}$/.test(pin)) return setError('PIN має містити 4–6 цифр');
    if (pinExists) {
      if (!(await verifyPin(pin))) return setError('Невірний PIN');
    } else {
      await savePin(pin);
    }
    await addUser(name);
    await AsyncStorage.removeItem(LOGIN_DRAFT_KEY);
    setShowGreeting(true);
    timer.current = setTimeout(() => {
      navigation.replace('Main', { screen: 'Overview', params: { username: name } });
    }, 1500);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.container, { backgroundColor: c.background }]}
    >
      <Text style={styles.logo}>💰</Text>
      <Text style={[styles.title, { color: c.text }]}>Трекер витрат</Text>
      <Text style={[styles.subtitle, { color: c.textMuted }]}>
        {pinExists === false ? 'Створіть PIN-код для захисту фінансів' : 'Увійдіть, щоб продовжити'}
      </Text>

      <TextInput
        style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.outline }]}
        placeholder="Введіть ваше ім'я"
        placeholderTextColor={c.textMuted}
        value={username}
        onChangeText={onChangeName}
        autoCapitalize="words"
        testID="username-input"
      />
      <TextInput
        style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.outline }]}
        placeholder={pinExists === false ? 'Новий PIN (4–6 цифр)' : 'PIN-код'}
        placeholderTextColor={c.textMuted}
        value={pin}
        onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        secureTextEntry
        testID="pin-input"
      />

      <View style={styles.switchRow}>
        <Text style={{ color: c.text }}>Запам’ятати мене</Text>
        <Switch value={rememberMe} onValueChange={setRememberMe} testID="remember-switch" />
      </View>

      {error && <Text style={[styles.error, { color: c.error }]}>{error}</Text>}
      <PrimaryButton title="Увійти" onPress={handleLogin} testID="login-button" />
      {showGreeting && (
        <Text style={[styles.greeting, { color: c.primary }]} testID="greeting">
          Привіт, {username.trim()}!
        </Text>
      )}

      {users.length > 0 && (
        <View style={styles.history}>
          <Text style={[styles.historyTitle, { color: c.textMuted }]}>Історія входів</Text>
          <View style={styles.historyRow}>
            {users.map((u) => (
              <Pressable
                key={u}
                onPress={() => onChangeName(u)}
                style={[styles.historyChip, { borderColor: c.outline }]}
              >
                <Text style={{ color: c.text }}>👤 {u}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  logo: { fontSize: 56, textAlign: 'center' },
  title: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 15, textAlign: 'center', marginBottom: spacing.md },
  input: { height: 52, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, fontSize: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  error: { textAlign: 'center' },
  greeting: { fontSize: 22, fontWeight: '700', textAlign: 'center', marginTop: spacing.sm },
  history: { marginTop: spacing.lg },
  historyTitle: { fontSize: 13, fontWeight: '700', marginBottom: spacing.sm },
  historyRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  historyChip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
});
