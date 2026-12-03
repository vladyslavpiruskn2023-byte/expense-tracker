import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { getCategory } from '../domain/categories';
import { formatMoney } from '../domain/finance';
import type { Expense } from '../domain/types';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';

interface Props {
  item: Expense;
  onPress?: (id: number) => void;
  onDelete?: (id: number) => void;
}

function formatDate(ts: number) {
  const d = new Date(ts);
  return d.toLocaleDateString('uk-UA', { day: '2-digit', month: 'short' }) +
    ', ' + d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

/**
 * Оптимізація (Лаб 6, профілювання): React.memo + стабільні колбеки з батьків,
 * тож при підвантаженні нової сторінки FlatList не перерендерює вже показані рядки.
 */
export const ExpenseItem = React.memo(function ExpenseItem({ item, onPress, onDelete }: Props) {
  const c = useTheme();
  const cat = getCategory(item.category);
  const row = (
    <Pressable
      onPress={() => onPress?.(item.id)}
      style={[styles.row, { backgroundColor: c.surface, borderColor: c.outline }]}
      testID={`expense-${item.id}`}
    >
      <View style={[styles.icon, { backgroundColor: cat.color + '33' }]}>
        <Text style={styles.emoji}>{cat.emoji}</Text>
      </View>
      <View style={styles.body}>
        <Text style={[styles.title, { color: c.text }]} numberOfLines={1}>
          {item.note || cat.label}
        </Text>
        <Text style={[styles.sub, { color: c.textMuted }]}>
          {cat.label} · {formatDate(item.timestamp)}
        </Text>
      </View>
      <Text style={[styles.amount, { color: c.text }]}>−{formatMoney(item.amount)}</Text>
    </Pressable>
  );
  if (!onDelete) return row;
  return (
    <ReanimatedSwipeable
      friction={2}
      rightThreshold={60}
      renderRightActions={() => (
        <Pressable style={[styles.delete, { backgroundColor: c.error }]} onPress={() => onDelete(item.id)}>
          <Text style={styles.deleteText}>Видалити</Text>
        </Pressable>
      )}
    >
      {row}
    </ReanimatedSwipeable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth, gap: spacing.md,
  },
  icon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 20 },
  body: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '700' },
  delete: { justifyContent: 'center', alignItems: 'center', width: 100, borderRadius: radius.md, marginLeft: spacing.sm },
  deleteText: { color: '#fff', fontWeight: '700' },
});
