import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CurrencyCode } from '../domain/types';

/**
 * Неконфіденційні налаштування — AsyncStorage (через middleware persist).
 * PIN і токен сюди НЕ потрапляють: вони живуть у expo-secure-store.
 */
export interface SettingsState {
  theme: 'dark' | 'light';
  rememberMe: boolean;
  monthlyBudget: number;
  displayCurrency: CurrencyCode;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  lastBudgetAlertDay: string | null;
  seeded: boolean;
  setTheme: (t: SettingsState['theme']) => void;
  setRememberMe: (v: boolean) => void;
  setMonthlyBudget: (v: number) => void;
  setDisplayCurrency: (c: CurrencyCode) => void;
  setReminder: (enabled: boolean, hour?: number, minute?: number) => void;
  markBudgetAlert: (day: string) => void;
  markSeeded: () => void;
}

export const SETTINGS_STORAGE_KEY = '@settings';

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      rememberMe: true,
      monthlyBudget: 20000,
      displayCurrency: 'UAH',
      reminderEnabled: false,
      reminderHour: 20,
      reminderMinute: 0,
      lastBudgetAlertDay: null,
      seeded: false,
      setTheme: (theme) => set({ theme }),
      setRememberMe: (rememberMe) => set({ rememberMe }),
      setMonthlyBudget: (monthlyBudget) => set({ monthlyBudget }),
      setDisplayCurrency: (displayCurrency) => set({ displayCurrency }),
      setReminder: (reminderEnabled, hour, minute) =>
        set((s) => ({
          reminderEnabled,
          reminderHour: hour ?? s.reminderHour,
          reminderMinute: minute ?? s.reminderMinute,
        })),
      markBudgetAlert: (lastBudgetAlertDay) => set({ lastBudgetAlertDay }),
      markSeeded: () => set({ seeded: true }),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
