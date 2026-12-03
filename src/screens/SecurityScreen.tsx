import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import type { SecurityScreenProps } from '../navigation/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { getAuthToken, savePin, verifyPin } from '../services/secureStorage';
import { parseAmount, formatMoney } from '../domain/finance';
import { Card, PrimaryButton, SectionTitle } from '../components/ui';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';

type Gate = 'checking' | 'locked' | 'unlocked';

/** Лаб 5: екран з чутливими даними відкривається лише після біометрії (або PIN як запасний варіант). */
export default function SecurityScreen({ navigation }: SecurityScreenProps) {
  const c = useTheme();
  const [gate, setGate] = useState<Gate>('checking');
  const [message, setMessage] = useState<string | null>(null);
  const [fallbackPin, setFallbackPin] = useState('');
  const [hasBiometry, setHasBiometry] = useState(false);

  const authenticate = useCallback(async () => {
    const hardware = await LocalAuthentication.hasHardwareAsync();
    setMessage(null);
    const enrolled = hardware && (await LocalAuthentication.isEnrolledAsync());
    setHasBiometry(enrolled);
    if (!enrolled) {
      setGate('locked');
      setMessage('Біометрія недоступна на цьому пристрої — введіть PIN.');
      return;
    }
    const res = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Підтвердіть доступ до фінансових налаштувань',
      cancelLabel: 'Скасувати',
      disableDeviceFallback: false,
    });
    if (res.success) setGate('unlocked');
    else {
      setGate('locked');
      setMessage(res.error === 'user_cancel' ? 'Автентифікацію скасовано.' : `Помилка: ${res.error}`);
    }
  }, []);

  useEffect(() => {
    // запит біометрії після того, як екран змонтовано (без синхронного setState в ефекті)
    const t = setTimeout(authenticate, 300);
    return () => clearTimeout(t);
  }, [authenticate]);

  if (gate !== 'unlocked') {
    return (
      <View style={[styles.locked, { backgroundColor: c.background }]}>
        <Text style={styles.lock}>🔒</Text>
        <Text style={[styles.lockTitle, { color: c.text }]}>Захищений розділ</Text>
        {message && <Text style={{ color: c.textMuted, textAlign: 'center' }}>{message}</Text>}
        {hasBiometry && <PrimaryButton title="Спробувати Face ID / відбиток" onPress={authenticate} />}
        <TextInput
          style={[styles.input, { color: c.text, backgroundColor: c.surface, borderColor: c.outline }]}
          placeholder="PIN-код"
          placeholderTextColor={c.textMuted}
          keyboardType="number-pad"
          secureTextEntry
          value={fallbackPin}
          onChangeText={setFallbackPin}
        />
        <PrimaryButton
          title="Розблокувати PIN-кодом"
          variant="outlined"
          onPress={async () => ((await verifyPin(fallbackPin)) ? setGate('unlocked') : setMessage('Невірний PIN'))}
        />
        <PrimaryButton title="Назад" variant="outlined" onPress={() => navigation.goBack()} />
      </View>
    );
  }
  return <SecureContent />;
}

function SecureContent() {
  const c = useTheme();
  const budget = useSettingsStore((s) => s.monthlyBudget);
  const setBudget = useSettingsStore((s) => s.setMonthlyBudget);
  const [budgetInput, setBudgetInput] = useState(String(budget));
  const [newPin, setNewPin] = useState('');
  const [token, setToken] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    getAuthToken().then(setToken);
  }, []);

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={styles.container}>
      <Card>
        <SectionTitle>Місячний бюджет</SectionTitle>
        <Text style={{ color: c.textMuted }}>Поточний: {formatMoney(budget)}</Text>
        <TextInput
          style={[styles.input, { color: c.text, backgroundColor: c.surfaceVariant, borderColor: c.outline }]}
          keyboardType="decimal-pad"
          value={budgetInput}
          onChangeText={setBudgetInput}
        />
        <PrimaryButton
          title="Зберегти бюджет"
          onPress={() => {
            const p = parseAmount(budgetInput);
            if (!p.ok) return setMsg(p.error);
            setBudget(p.value);
            setMsg('Бюджет збережено');
          }}
        />
      </Card>
      <Card>
        <SectionTitle>Змінити PIN</SectionTitle>
        <TextInput
          style={[styles.input, { color: c.text, backgroundColor: c.surfaceVariant, borderColor: c.outline }]}
          keyboardType="number-pad"
          secureTextEntry
          placeholder="Новий PIN (4–6 цифр)"
          placeholderTextColor={c.textMuted}
          value={newPin}
          onChangeText={(t) => setNewPin(t.replace(/\D/g, '').slice(0, 6))}
        />
        <PrimaryButton
          title="Зберегти PIN у SecureStore"
          variant="outlined"
          onPress={() => savePin(newPin).then(() => setMsg('PIN оновлено'), (e: Error) => setMsg(e.message))}
        />
      </Card>
      <Card>
        <SectionTitle>Сесійний токен (expo-secure-store)</SectionTitle>
        <Text style={{ color: c.text, fontFamily: 'Courier' }}>
          {token ? `${token.slice(0, 14)}…${token.slice(-4)}` : '—'}
        </Text>
      </Card>
      {msg && <Text style={{ color: c.primary, textAlign: 'center' }}>{msg}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  locked: { flex: 1, justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  lock: { fontSize: 56, textAlign: 'center' },
  lockTitle: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  input: { height: 50, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, fontSize: 16, marginVertical: spacing.sm },
});
