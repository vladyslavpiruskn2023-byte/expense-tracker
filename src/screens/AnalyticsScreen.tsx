import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { TabScreenProps } from '../navigation/types';
import { useMonthTotals } from '../hooks/queries';
import { useSettingsStore } from '../store/useSettingsStore';
import { BudgetPieChart, BudgetProgress } from '../components/BudgetPieChart';
import { Card, SectionTitle } from '../components/ui';
import { getCategory } from '../domain/categories';
import { formatMoney } from '../domain/finance';
import { useTheme } from '../theme/useTheme';
import { spacing } from '../theme/colors';
import { useLifecycleLogger } from '../hooks/useLifecycleLogger';

export default function AnalyticsScreen({ navigation }: TabScreenProps<'Analytics'>) {
  useLifecycleLogger('Analytics');
  const c = useTheme();
  const budget = useSettingsStore((s) => s.monthlyBudget);
  const totals = useMonthTotals(); // SQL: SUM(amount) GROUP BY category
  const data = totals.data ?? [];
  const spent = data.reduce((s, d) => s + d.total, 0);
  const monthName = new Date().toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' });

  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.month, { color: c.text }]}>Аналітика · {monthName}</Text>
      <Card>
        <SectionTitle>Розподіл за категоріями</SectionTitle>
        <BudgetPieChart data={data} />
      </Card>
      <Card>
        <SectionTitle>Бюджет</SectionTitle>
        <BudgetProgress spent={spent} budget={budget} />
      </Card>
      <SectionTitle>Категорії</SectionTitle>
      {data.map((d) => {
        const cat = getCategory(d.category);
        const pct = budget > 0 ? (d.total / budget) * 100 : 0;
        return (
          <Pressable
            key={d.category}
            onPress={() => navigation.navigate('ExpenseHistory', { category: d.category })}
            style={[styles.row, { backgroundColor: c.surface, borderColor: c.outline }]}
          >
            <Text style={styles.emoji}>{cat.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.text, fontWeight: '600' }}>{cat.label}</Text>
              <View style={[styles.bar, { backgroundColor: c.surfaceVariant }]}>
                <View style={{ width: `${Math.min(pct, 100)}%`, height: '100%', backgroundColor: cat.color, borderRadius: 3 }} />
              </View>
            </View>
            <Text style={{ color: c.text, fontWeight: '700' }}>{formatMoney(d.total)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md, paddingBottom: 40 },
  month: { fontSize: 20, fontWeight: '800', textTransform: 'capitalize' },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, padding: spacing.md, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth },
  emoji: { fontSize: 22 },
  bar: { height: 6, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
});
