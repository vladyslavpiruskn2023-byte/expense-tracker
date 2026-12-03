import { useCallback, useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/** Лаб 2: логування життєвого циклу — AppState + фокус екрана. */
export function useLifecycleLogger(screen: string) {
  useEffect(() => {
    console.log(`[Lifecycle] ${screen}: mount`);
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      console.log(`[AppState] ${screen}: ${state}`);
    });
    return () => {
      sub.remove();
      console.log(`[Lifecycle] ${screen}: unmount`);
    };
  }, [screen]);

  useFocusEffect(
    useCallback(() => {
      console.log(`[Focus] ${screen}: focused`);
      return () => console.log(`[Focus] ${screen}: blurred`);
    }, [screen]),
  );
}
