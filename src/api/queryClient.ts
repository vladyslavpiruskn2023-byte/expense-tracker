import { QueryClient, onlineManager } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

// TanStack Query дізнається про стан мережі з NetInfo
onlineManager.setEventListener((setOnline) =>
  NetInfo.addEventListener((state) => setOnline(!!state.isConnected)),
);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 хвилин дані вважаються свіжими
      gcTime: 1000 * 60 * 60 * 24, // кеш живе добу (потрібно для persist)
      retry: 2,
      networkMode: 'offlineFirst',
    },
  },
});

// AI-завдання Лаб 4: персистентність кешу TanStack Query в AsyncStorage
export const asyncStoragePersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'EXPENSE_TRACKER_QUERY_CACHE',
});
