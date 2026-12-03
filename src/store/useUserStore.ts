import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { saveAuthToken, deleteAuthToken } from '../services/secureStorage';

interface UserState {
  users: string[];
  currentUser: string | null;
  loadUsers: () => Promise<void>;
  addUser: (name: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const USERS_KEY = '@users_history';
export const CURRENT_USER_KEY = '@current_user';

export const useUserStore = create<UserState>((set, get) => ({
  users: [],
  currentUser: null,
  loadUsers: async () => {
    const [data, current] = await Promise.all([
      AsyncStorage.getItem(USERS_KEY),
      AsyncStorage.getItem(CURRENT_USER_KEY),
    ]);
    set({ users: data ? JSON.parse(data) : [], currentUser: current });
  },
  addUser: async (name: string) => {
    const clean = name.trim();
    const updated = [clean, ...get().users.filter((u) => u !== clean)].slice(0, 5);
    set({ users: updated, currentUser: clean });
    await AsyncStorage.multiSet([
      [USERS_KEY, JSON.stringify(updated)],
      [CURRENT_USER_KEY, clean],
    ]);
    // Сесійний токен — тільки в зашифроване сховище
    await saveAuthToken(`jwt_mock_token_${Date.now()}`);
  },
  logout: async () => {
    set({ currentUser: null });
    await AsyncStorage.removeItem(CURRENT_USER_KEY);
    await deleteAuthToken();
  },
}));
