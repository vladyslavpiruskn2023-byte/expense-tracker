import React, { useCallback, useEffect, useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import type { TabScreenProps } from '../navigation/types';
import { useMonthExpenses, useRatesQuery } from '../hooks/queries';
import { useSettingsStore } from '../store/useSettingsStore';
import { useUserStore } from '../store/useUserStore';
import { calcBalance, convertFromUah, formatMoney, totalSpent } from '../domain/finance';
import { Card, SectionTitle } from '../components/ui';
import { BudgetProgress } from '../components/BudgetPieChart';
import { ExpenseItem } from '../components/ExpenseItem';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';
import { useLifecycleLogger } from '../hooks/useLifecycleLogger';

export default function OverviewScreen({ navigation, route }: TabScreenProps<'Overview'>) {
  useLifecycleLogger('Overview');
  const c = useTheme();
  const net = useNetInfo();
  const currentUser = useUserStore((s) => s.currentUser);
  const loadUsers = useUserStore((s) => s.loadUsers);
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);
  const username = route.params?.username ?? currentUser ?? 'друже';
  const budget = useSettingsStore((s) => s.monthlyBudget);
  const month = useMonthExpenses();
  const rates = useRatesQuery();

  const expenses = useMemo(() => month.data ?? [], [month.data]);
  // Реактивний підрахунок: перераховується щоразу, коли змінюється кеш витрат
  const spent = useMemo(() => totalSpent(expenses), [expenses]);
  const balance = useMemo(() => calcBalance(budget, expenses), [budget, expenses]);
  const rateList = rates.data?.rates ?? [];
  const usd = convertFromUah(balance, 'USD', rateList);
  const eur = convertFromUah(balance, 'EUR', rateList);

  const onRefresh = useCallback(() => {
    rates.refetch();
    month.refetch();
  }, [rates, month]);
  const openExpense = useCallback((id: number) => navigation.navigate('AddExpense', { expenseId: id }), [navigation]);

  const offline = net.isConnected === false;
  const fromCache = rates.data?.source === 'cache';

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={rates.isRefetching} onRefresh={onRefresh} tintColor={c.primary} />}
      >
        <Text style={[styles.hello, { color: c.textMuted }]}>Вітаємо, {username}!</Text>

        {(offline || fromCache) && (
          <View style={[styles.banner, { backgroundColor: c.warning + '22', borderColor: c.warning }]} testID="offline-banner">
            <Text style={{ color: c.text }}>
              📴 Офлайн-режим: курси з локального кешу
              {rates.data?.fetchedAt ? ` від ${new Date(rates.data.fetchedAt).toLocaleString('uk-UA')}` : ''}
            </Text>
          </View>
        )}

        <Card style={{ backgroundColor: c.primary + '1F', borderColor: c.primary }}>
          <Text style={[styles.cardLabel, { color: c.textMuted }]}>Залишок бюджету на місяць</Text>
          <Text style={[styles.balance, { color: balance < 0 ? c.error : c.text }]} testID="balance">
            {formatMoney(balance)}
          </Text>
          <Text style={{ color: c.textMuted }}>
            ≈ {usd !== null ? formatMoney(usd, 'USD') : '— $'} · {eur !== null ? formatMoney(eur, 'EUR') : '— €'}
          </Text>
          <View style={{ height: spacing.md }} />
          <BudgetProgress spent={spent} budget={budget} />
        </Card>

        <Card>
          <SectionTitle>Курс НБУ</SectionTitle>
          {rates.isLoading && <Text style={{ color: c.textMuted }}>Завантаження…</Text>}
          {rates.isError && !rates.data && (
            <Text style={{ color: c.error }}>Не вдалося отримати курс: {rates.error.message}</Text>
          )}
          <View style={styles.ratesRow}>
            {rateList.map((r) => (
              <View key={r.code} style={[styles.rate, { backgroundColor: c.surfaceVariant }]}>
                <Text style={[styles.rateCode, { color: c.textMuted }]}>{r.code === 'USD' ? '🇺🇸 USD' : '🇪🇺 EUR'}</Text>
                <Text style={[styles.rateValue, { color: c.text }]}>{r.rate.toFixed(2)} ₴</Text>
              </View>
            ))}
          </View>
          {rateList[0] && (
            <Text style={[styles.rateDate, { color: c.textMuted }]}>
              Дата курсу: {rateList[0].date} · джерело: {fromCache ? 'кеш SQLite' : 'bank.gov.ua'}
            </Text>
          )}
        </Card>

        <View style={styles.listHeader}>
          <SectionTitle>Останні витрати</SectionTitle>
          <Pressable onPress={() => navigation.navigate('ExpenseHistory', { category: null })}>
            <Text style={{ color: c.primary, fontWeight: '700' }}>Уся історія →</Text>
          </Pressable>
        </View>
        {expenses.slice(0, 5).map((e) => (
          <ExpenseItem key={e.id} item={e} onPress={openExpense} />
        ))}
        {!month.isLoading && expenses.length === 0 && (
          <Text style={{ color: c.textMuted }}>Цього місяця ще немає витрат. Натисніть «+», щоб додати.</Text>
        )}
      </ScrollView>

      <Pressable
        style={[styles.fab, { backgroundColor: c.primary }]}
        onPress={() => navigation.navigate('AddExpense')}
        accessibilityLabel="Додати витрату"
        testID="fab-add"
      >
        <Text style={[styles.fabText, { color: c.onPrimary }]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 100 },
  hello: { fontSize: 16 },
  banner: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  cardLabel: { fontSize: 13 },
  balance: { fontSize: 36, fontWeight: '800', marginVertical: 4 },
  ratesRow: { flexDirection: 'row', gap: spacing.md },
  rate: { flex: 1, borderRadius: radius.md, padding: spacing.md },
  rateCode: { fontSize: 13, fontWeight: '600' },
  rateValue: { fontSize: 20, fontWeight: '800', marginTop: 2 },
  rateDate: { fontSize: 12, marginTop: spacing.sm },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: spacing.sm },
  fab: {
    position: 'absolute', right: spacing.xl, bottom: spacing.xl, width: 62, height: 62, borderRadius: 31,
    alignItems: 'center', justifyContent: 'center', elevation: 6, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 },
  },
  fabText: { fontSize: 34, fontWeight: '600', marginTop: -2 },
});
