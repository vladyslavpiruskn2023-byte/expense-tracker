import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as Device from 'expo-device';

export const REMINDER_ID = 'daily-expense-reminder';
export const REMINDER_CHANNEL = 'reminders';
export const ADD_EXPENSE_URL = 'expensetracker://add';

export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureAndroidChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: 'Нагадування про витрати',
      importance: AndroidImportance.HIGH,
    });
  }
}

export type PermissionResult = 'granted' | 'denied' | 'unavailable';

/** Запит дозволу. Відмову користувача повертаємо як 'denied' — UI показує пояснення. */
export async function registerForPushNotificationsAsync(): Promise<PermissionResult> {
  if (!Device.isDevice && Platform.OS === 'android') return 'unavailable';
  await ensureAndroidChannel();
  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  return status === 'granted' ? 'granted' : 'denied';
}

/**
 * Щоденне нагадування о hour:minute. DAILY-тригер зберігається системою:
 * на Android expo-notifications сам перепланує його після перезавантаження
 * (BroadcastReceiver на BOOT_COMPLETED + дозвіл RECEIVE_BOOT_COMPLETED),
 * на iOS — UNCalendarNotificationTrigger переживає перезапуск.
 */
export async function scheduleDailyReminder(hour = 20, minute = 0): Promise<string> {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => undefined);
  return Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: 'Трекер витрат 💰',
      body: 'Не забудьте зафіксувати сьогоднішні витрати!',
      data: { url: ADD_EXPENSE_URL },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: REMINDER_CHANNEL,
    },
  });
}

export async function cancelDailyReminder() {
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID);
}

/** Тестове сповіщення через 2 секунди (крок 2 методички). */
export async function scheduleTestNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Не забудьте зафіксувати витрати 📬',
      body: 'Натисніть, щоб одразу додати нову транзакцію.',
      data: { url: ADD_EXPENSE_URL },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      channelId: REMINDER_CHANNEL,
    },
  });
}

export async function showBudgetAlert(title: string, body: string) {
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { url: 'expensetracker://analytics' } },
    trigger: null,
  });
}
