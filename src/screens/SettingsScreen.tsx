import React, { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import * as BackgroundTask from 'expo-background-task';
import { useQueryClient } from '@tanstack/react-query';
import type { TabScreenProps } from '../navigation/types';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUserStore } from '../store/useUserStore';
import {
  cancelDailyReminder, registerForPushNotificationsAsync, scheduleDailyReminder, scheduleTestNotification,
} from '../notifications/notifications';
import { registerBudgetTask, runBudgetCheck, triggerBudgetTaskForTesting } from '../notifications/backgroundTask';
import { insertExpense } from '../db/database';
import { generateMockExpenses } from '../db/seed';
import { Card, PrimaryButton, SectionTitle } from '../components/ui';
import type { CurrencyCode } from '../domain/types';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';
import { useLifecycleLogger } from '../hooks/useLifecycleLogger';

export default function SettingsScreen({ navigation }: TabScreenProps<'Settings'>) {
  useLifecycleLogger('Settings');
  const c = useTheme();
  const qc = useQueryClient();
  const s = useSettingsStore();
  const logout = useUserStore((u) => u.logout);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [taskStatus, setTaskStatus] = useState<string>('…');

  useEffect(() => {
    BackgroundTask.getStatusAsync()
      .then((st) => setTaskStatus(st === BackgroundTask.BackgroundTaskStatus.Available ? 'доступна' : 'обмежена системою'))
      .catch(() => setTaskStatus('недоступна'));
  }, []);

  const toggleReminder = async (enabled: boolean) => {
    if (!enabled) {
      await cancelDailyReminder();
      s.setReminder(false);
      return;
    }
    const perm = await registerForPushNotificationsAsync();
    if (perm !== 'granted') {
      // Обробка відмови: не вмикаємо перемикач і пояснюємо, як дати дозвіл
      setPermissionDenied(true);
      s.setReminder(false);
      return;
    }
    setPermissionDenied(false);
    await scheduleDailyReminder(s.reminderHour, s.reminderMinute);
    await registerBudgetTask();
    s.setReminder(true);
  };

  const sendTest = async () => {
    const perm = await registerForPushNotificationsAsync();
    if (perm !== 'granted') return setPermissionDenied(true);
    await scheduleTestNotification();
  };

  const seed = async () => {
    for (const e of generateMockExpenses()) await insertExpense(e);
    await qc.invalidateQueries({ queryKey: ['expenses'] });
    Alert.alert('Готово', 'Додано 45 демонстраційних витрат');
  };

  const currencies: CurrencyCode[] = ['UAH', 'USD', 'EUR'];

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={styles.container}>
      <Card>
        <SectionTitle>Вигляд</SectionTitle>
        <Row label="Темна тема">
          <Switch value={s.theme === 'dark'} onValueChange={(v) => s.setTheme(v ? 'dark' : 'light')} />
        </Row>
        <Row label="Запам’ятати мене">
          <Switch value={s.rememberMe} onValueChange={s.setRememberMe} />
        </Row>
        <Text style={[styles.label, { color: c.text, marginTop: spacing.sm }]}>Валюта відображення</Text>
        <View style={[styles.segmented, { borderColor: c.outline }]}>
          {currencies.map((cur) => (
            <Pressable
              key={cur}
              onPress={() => s.setDisplayCurrency(cur)}
              style={[styles.segment, s.displayCurrency === cur && { backgroundColor: c.primary + '33' }]}
            >
              <Text style={{ color: c.text, fontWeight: '600' }}>{cur}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      <Card>
        <SectionTitle>Сповіщення та фонові задачі</SectionTitle>
        <Row label={`Щоденне нагадування о ${String(s.reminderHour).padStart(2, '0')}:${String(s.reminderMinute).padStart(2, '0')}`}>
          <Switch value={s.reminderEnabled} onValueChange={toggleReminder} testID="reminder-switch" />
        </Row>
        {permissionDenied && (
          <View style={[styles.warn, { borderColor: c.warning, backgroundColor: c.warning + '1A' }]}>
            <Text style={{ color: c.text }}>
              Ви заборонили сповіщення. Нагадування не працюватимуть, доки ви не дозволите їх у налаштуваннях системи.
            </Text>
            <Pressable onPress={() => Linking.openSettings()}>
              <Text style={{ color: c.primary, fontWeight: '700', marginTop: 6 }}>Відкрити налаштування →</Text>
            </Pressable>
          </View>
        )}
        <Text style={[styles.hint, { color: c.textMuted }]}>Фонова перевірка бюджету: {taskStatus}</Text>
        <View style={styles.buttons}>
          <PrimaryButton title="Тестове сповіщення (2 с)" variant="outlined" onPress={sendTest} />
          <PrimaryButton
            title="Запустити фонову перевірку"
            variant="outlined"
            onPress={async () => {
              const triggered = await triggerBudgetTaskForTesting().catch(() => false);
              if (!triggered) await runBudgetCheck();
            }}
          />
        </View>
      </Card>

      <Card>
        <SectionTitle>Безпека</SectionTitle>
        <PrimaryButton title="🔒 Бюджет і PIN (Face ID)" onPress={() => navigation.navigate('Security')} />
      </Card>

      <Card>
        <SectionTitle>Дані</SectionTitle>
        <View style={styles.buttons}>
          <PrimaryButton title="Додати демо-дані" variant="outlined" onPress={seed} />
          <PrimaryButton
            title="Вийти"
            variant="outlined"
            onPress={async () => {
              await logout();
              navigation.getParent()?.reset({ index: 0, routes: [{ name: 'Login' }] });
            }}
          />
        </View>
      </Card>
    </ScrollView>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[styles.label, { color: c.text }]}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  label: { fontSize: 15, flex: 1 },
  segmented: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.pill, overflow: 'hidden', marginTop: spacing.sm },
  segment: { flex: 1, alignItems: 'center', paddingVertical: 10 },
  warn: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.sm },
  hint: { fontSize: 12, marginTop: spacing.sm },
  buttons: { gap: spacing.sm, marginTop: spacing.sm },
});
