import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { AddExpenseScreenProps } from '../navigation/types';
import type { CategoryId } from '../domain/types';
import { parseAmount } from '../domain/finance';
import { CategoryChips } from '../components/CategoryChips';
import { PrimaryButton, SectionTitle } from '../components/ui';
import { useExpenseMutations } from '../hooks/queries';
import { getExpenseById } from '../db/database';
import { useTheme } from '../theme/useTheme';
import { radius, spacing } from '../theme/colors';
import { useLifecycleLogger } from '../hooks/useLifecycleLogger';

/** Лаб 1 (тема): екран додавання витрати з валідацією суми > 0. Також редагування (CRUD Update). */
export default function AddExpenseScreen({ navigation, route }: AddExpenseScreenProps) {
  useLifecycleLogger('AddExpense');
  const c = useTheme();
  const expenseId = route.params?.expenseId;
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CategoryId | null>(route.params?.presetCategory ?? null);
  const [note, setNote] = useState('');
  const [timestamp, setTimestamp] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { add, update, remove } = useExpenseMutations();

  useEffect(() => {
    navigation.setOptions({ title: expenseId ? 'Редагування витрати' : 'Нова витрата' });
    if (expenseId) {
      getExpenseById(expenseId).then((e) => {
        if (!e) return;
        setAmount(String(e.amount));
        setCategory(e.category);
        setNote(e.note);
        setTimestamp(e.timestamp);
      });
    }
  }, [expenseId, navigation]);

  const onSave = async () => {
    const parsed = parseAmount(amount);
    if (!parsed.ok) return setError(parsed.error);
    if (!category) return setError('Оберіть категорію');
    setError(null);
    if (expenseId) {
      await update.mutateAsync({ id: expenseId, amount: parsed.value, category, note: note.trim(), timestamp: timestamp ?? Date.now() });
    } else {
      await add.mutateAsync({ amount: parsed.value, category, note: note.trim(), timestamp: Date.now() });
    }
    navigation.goBack();
  };

  const onDelete = () => {
    if (!expenseId) return;
    Alert.alert('Видалити витрату?', 'Цю дію не можна скасувати.', [
      { text: 'Скасувати', style: 'cancel' },
      {
        text: 'Видалити', style: 'destructive',
        onPress: async () => {
          await remove.mutateAsync(expenseId);
          navigation.goBack();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <SectionTitle>Сума</SectionTitle>
        <View style={[styles.amountBox, { backgroundColor: c.surface, borderColor: error ? c.error : c.outline }]}>
          <TextInput
            style={[styles.amountInput, { color: c.text }]}
            value={amount}
            onChangeText={(t) => { setAmount(t); setError(null); }}
            placeholder="0.00"
            placeholderTextColor={c.textMuted}
            keyboardType="decimal-pad"
            autoFocus={!expenseId}
            testID="amount-input"
          />
          <Text style={[styles.currency, { color: c.textMuted }]}>₴</Text>
        </View>

        <SectionTitle>Категорія</SectionTitle>
        <CategoryChips value={category} onChange={setCategory} wrap />

        <SectionTitle>Нотатка</SectionTitle>
        <TextInput
          style={[styles.note, { color: c.text, backgroundColor: c.surface, borderColor: c.outline }]}
          value={note}
          onChangeText={setNote}
          placeholder="Напр., Сільпо — продукти"
          placeholderTextColor={c.textMuted}
          maxLength={80}
          testID="note-input"
        />

        {error && <Text style={[styles.error, { color: c.error }]} testID="amount-error">{error}</Text>}
        <PrimaryButton
          title={expenseId ? 'Зберегти зміни' : 'Зафіксувати витрату'}
          onPress={onSave}
          loading={add.isPending || update.isPending}
          testID="save-button"
        />
        {expenseId && <PrimaryButton title="Видалити" variant="outlined" onPress={onDelete} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.xl, gap: spacing.md },
  amountBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.lg },
  amountInput: { flex: 1, fontSize: 40, fontWeight: '800', paddingVertical: spacing.md },
  currency: { fontSize: 32, fontWeight: '700' },
  note: { height: 50, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: spacing.lg, fontSize: 16 },
  error: { fontSize: 14 },
});
