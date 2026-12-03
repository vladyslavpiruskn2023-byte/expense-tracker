import React from 'react';
import { Text } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { RootStackParamList, TabParamList } from './types';
import LoginScreen from '../screens/LoginScreen';
import OverviewScreen from '../screens/OverviewScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import AddExpenseScreen from '../screens/AddExpenseScreen';
import ExpenseHistoryScreen from '../screens/ExpenseHistoryScreen';
import SecurityScreen from '../screens/SecurityScreen';
import { useTheme } from '../theme/useTheme';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
}

/** AI-завдання Лаб 2: Bottom Navigation між оглядом, аналітикою та налаштуваннями з анімацією. */
function MainTabs() {
  const c = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        animation: 'shift',
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.text,
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.outline },
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textMuted,
      }}
    >
      <Tab.Screen name="Overview" component={OverviewScreen} options={{ title: 'Огляд', tabBarIcon: ({ focused }) => <TabIcon emoji="💳" focused={focused} /> }} />
      <Tab.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Аналітика', tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} /> }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: 'Налаштування', tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" focused={focused} /> }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator({ initialRouteName }: { initialRouteName: keyof RootStackParamList }) {
  const c = useTheme();
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.text,
        contentStyle: { backgroundColor: c.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false, title: 'Головна' }} />
      <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: 'Нова витрата', presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="ExpenseHistory" component={ExpenseHistoryScreen} options={{ title: 'Історія' }} />
      <Stack.Screen name="Security" component={SecurityScreen} options={{ title: 'Бюджет і PIN' }} />
    </Stack.Navigator>
  );
}
