import * as Linking from 'expo-linking';
import * as Notifications from 'expo-notifications';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/**
 * Deep links: expensetracker://add, expensetracker://history/food.
 * Натискання на сповіщення перетворюється на deep link з data.url.
 */
export const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'expensetracker://'],
  config: {
    screens: {
      Login: 'login',
      Main: {
        screens: { Overview: 'overview', Analytics: 'analytics', Settings: 'settings' },
      },
      AddExpense: 'add',
      ExpenseHistory: {
        path: 'history/:category?',
        parse: { category: (c: string) => (c ? c : null) },
      },
      Security: 'security',
    },
  },
  async getInitialURL() {
    const url = await Linking.getInitialURL();
    if (url) return url;
    // застосунок запущено кліком по сповіщенню з «холодного» старту
    const response = Notifications.getLastNotificationResponse();
    const fromNotification = response?.notification.request.content.data?.url;
    return typeof fromNotification === 'string' ? fromNotification : null;
  },
  subscribe(listener) {
    const linkSub = Linking.addEventListener('url', ({ url }) => listener(url));
    const notifSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const url = response.notification.request.content.data?.url;
      if (typeof url === 'string') listener(url);
    });
    return () => {
      linkSub.remove();
      notifSub.remove();
    };
  },
};
