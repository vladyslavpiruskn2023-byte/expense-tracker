import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { CATEGORIES } from '../domain/categories';
import type { CategoryId } from '../domain/types';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';

interface Props {
  value: CategoryId | null;
  onChange: (c: CategoryId | null) => void;
  allowAll?: boolean;
  wrap?: boolean;
}

/** Аналог FilterChip з Material 3: вибір однієї категорії. */
export const CategoryChips = React.memo(function CategoryChips({ value, onChange, allowAll, wrap }: Props) {
  const c = useTheme();
  const items = allowAll ? [{ id: null, label: 'Усі', emoji: '✨', color: c.primary }, ...CATEGORIES] : CATEGORIES;
  const chips = items.map((cat) => {
    const selected = value === cat.id;
    return (
      <Pressable
        key={cat.id ?? 'all'}
        testID={`chip-${cat.id ?? 'all'}`}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={() => onChange(cat.id as CategoryId | null)}
        style={[
          styles.chip,
          { borderColor: selected ? cat.color : c.outline, backgroundColor: selected ? cat.color + '33' : 'transparent' },
        ]}
      >
        <Text style={[styles.text, { color: selected ? c.text : c.textMuted }]}>
          {cat.emoji} {cat.label}
        </Text>
      </Pressable>
    );
  });
  if (wrap) return <ScrollView contentContainerStyle={styles.wrap} scrollEnabled={false}>{chips}</ScrollView>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {chips}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  row: { gap: spacing.sm, paddingVertical: spacing.xs },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 },
  text: { fontSize: 14, fontWeight: '600' },
});
