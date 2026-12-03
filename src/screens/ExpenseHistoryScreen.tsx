import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ExpenseHistoryScreenProps } from '../navigation/types';
import type { CategoryId, Expense } from '../domain/types';
import { useExpenseMutations, useExpensesInfinite } from '../hooks/queries';
import { CategoryChips } from '../components/CategoryChips';
import { ExpenseItem } from '../components/ExpenseItem';
import { getCategory } from '../domain/categories';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';
import { useLifecycleLogger } from '../hooks/useLifecycleLogger';

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Екран історії: типізований параметр category, пошук (у queryKey), нескінченна пагінація. */
export default function ExpenseHistoryScreen({ navigation, route }: ExpenseHistoryScreenProps) {
  useLifecycleLogger('ExpenseHistory');
  const c = useTheme();
  const category = route.params.category;
  const [search, setSearch] = useState('');
  const debounced = useDebounced(search);
  const query = useExpensesInfinite(category, debounced);
  const { remove } = useExpenseMutations();

  useEffect(() => {
    navigation.setOptions({ title: category ? `Історія: ${getCategory(category).label}` : 'Уся історія' });
  }, [category, navigation]);

  const items = useMemo(() => query.data?.pages.flat() ?? [], [query.data]);
  const onPress = useCallback((id: number) => navigation.navigate('AddExpense', { expenseId: id }), [navigation]);
  const onDelete = useCallback((id: number) => remove.mutate(id), [remove]);
  const renderItem = useCallback(
    ({ item }: { item: Expense }) => <ExpenseItem item={item} onPress={onPress} onDelete={onDelete} />,
    [onPress, onDelete],
  );
  const onEndReached = useCallback(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
  }, [query]);

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={styles.header}>
        <TextInput
          style={[styles.search, { color: c.text, backgroundColor: c.surface, borderColor: c.outline }]}
          placeholder="🔍 Пошук за нотаткою"
          placeholderTextColor={c.textMuted}
          value={search}
          onChangeText={setSearch}
          testID="search-input"
        />
        <CategoryChips
          value={category}
          allowAll
          onChange={(next: CategoryId | null) => navigation.setParams({ category: next })}
        />
      </View>
      {query.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={c.primary} />
      ) : query.isError ? (
        <Text style={[styles.empty, { color: c.error }]}>Помилка: {query.error.message}</Text>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(e) => String(e.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={Separator}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.4}
          refreshing={query.isRefetching && !query.isFetchingNextPage}
          onRefresh={query.refetch}
          ListFooterComponent={query.isFetchingNextPage ? <ActivityIndicator color={c.primary} style={{ margin: 16 }} /> : undefined}
          ListEmptyComponent={<Text style={[styles.empty, { color: c.textMuted }]}>Нічого не знайдено</Text>}
          initialNumToRender={12}
          windowSize={7}
        />
      )}
    </View>
  );
}

const Separator = () => <View style={{ height: spacing.sm }} />;

const styles = StyleSheet.create({
  header: { padding: spacing.lg, paddingBottom: spacing.sm, gap: spacing.sm },
  search: { height: 46, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.lg, fontSize: 15 },
  list: { padding: spacing.lg, paddingTop: spacing.sm },
  empty: { textAlign: 'center', marginTop: 40 },
});
