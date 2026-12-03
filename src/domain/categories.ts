import type { CategoryId } from './types';
import { categoryColors } from '../theme/colors';

export interface Category {
  id: CategoryId;
  label: string;
  emoji: string;
  color: string;
}

export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Їжа', emoji: '🍔', color: categoryColors.food },
  { id: 'transport', label: 'Транспорт', emoji: '🚌', color: categoryColors.transport },
  { id: 'housing', label: 'Житло', emoji: '🏠', color: categoryColors.housing },
  { id: 'entertainment', label: 'Розваги', emoji: '🎬', color: categoryColors.entertainment },
  { id: 'health', label: "Здоров'я", emoji: '💊', color: categoryColors.health },
  { id: 'other', label: 'Інше', emoji: '📦', color: categoryColors.other },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export function getCategory(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === 'string' && (CATEGORY_IDS as string[]).includes(value);
}
