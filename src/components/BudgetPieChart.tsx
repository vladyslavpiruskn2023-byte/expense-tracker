import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { getCategory } from '../domain/categories';
import { formatMoney } from '../domain/finance';
import type { CategoryTotal } from '../domain/types';
import { useTheme } from '../theme/useTheme';
import { spacing } from '../theme/colors';

/**
 * AI-завдання Лаб 4: кругова (donut) діаграма розподілу бюджету за категоріями.
 * Кожен сегмент — коло з strokeDasharray, повернуте на накопичений кут.
 */
export function BudgetPieChart({ data, size = 180 }: { data: CategoryTotal[]; size?: number }) {
  const c = useTheme();
  const stroke = 26;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const total = data.reduce((s, d) => s + d.total, 0);

  const segments = useMemo(() => {
    const fractions = data.map((d) => (total > 0 ? d.total / total : 0));
    // offset сегмента = сума часток усіх попередніх сегментів
    return data.map((d, i) => ({
      ...d,
      fraction: fractions[i],
      offset: fractions.slice(0, i).reduce((a, b) => a + b, 0),
    }));
  }, [data, total]);

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.surfaceVariant} strokeWidth={stroke} fill="none" />
            {segments.map((s) => (
              <Circle
                key={s.category}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={getCategory(s.category).color}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${Math.max(s.fraction * circumference - 2, 0)} ${circumference}`}
                strokeDashoffset={-s.offset * circumference}
              />
            ))}
          </G>
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]}>
          <Text style={[styles.totalLabel, { color: c.textMuted }]}>Разом</Text>
          <Text style={[styles.total, { color: c.text }]}>{formatMoney(total)}</Text>
        </View>
      </View>
      <View style={styles.legend}>
        {segments.map((s) => {
          const cat = getCategory(s.category);
          return (
            <View key={s.category} style={styles.legendRow}>
              <View style={[styles.dot, { backgroundColor: cat.color }]} />
              <Text style={[styles.legendText, { color: c.text }]}>{cat.label}</Text>
              <Text style={[styles.legendPct, { color: c.textMuted }]}>{Math.round(s.fraction * 100)}%</Text>
            </View>
          );
        })}
        {segments.length === 0 && <Text style={{ color: c.textMuted }}>Цього місяця витрат ще немає</Text>}
      </View>
    </View>
  );
}

export function BudgetProgress({ spent, budget }: { spent: number; budget: number }) {
  const c = useTheme();
  const ratio = budget > 0 ? Math.min(spent / budget, 1) : 0;
  const color = spent > budget ? c.error : ratio >= 0.8 ? c.warning : c.primary;
  return (
    <View>
      <View style={[styles.track, { backgroundColor: c.surfaceVariant }]}>
        <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={[styles.progressText, { color: c.textMuted }]}>
        Витрачено {formatMoney(spent)} з {formatMoney(budget)} ({budget > 0 ? Math.round((spent / budget) * 100) : 0}%)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  center: { alignItems: 'center', justifyContent: 'center' },
  totalLabel: { fontSize: 12 },
  total: { fontSize: 16, fontWeight: '800' },
  legend: { flex: 1, gap: 6 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { flex: 1, fontSize: 13 },
  legendPct: { fontSize: 13, fontWeight: '600' },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  progressText: { fontSize: 12, marginTop: 6 },
});
