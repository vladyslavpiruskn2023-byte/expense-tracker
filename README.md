# 💰 Трекер витрат (Expense Tracker)

Кросплатформний мобільний застосунок на **React Native (Expo SDK 58) + TypeScript** для обліку особистих витрат.
Індивідуальний проєкт з дисципліни «Програмування мобільних додатків» (НУ «Львівська політехніка», тема №3, трек React Native).

## Можливості

- Додавання, редагування й видалення витрат (сума з валідацією, категорія, нотатка) — **SQLite (expo-sqlite)**
- Залишок місячного бюджету з реактивним перерахунком і конвертацією в USD/EUR за **курсом НБУ**
- **Offline-First**: курси кешуються в SQLite, без мережі показується кеш (банер «Офлайн-режим»)
- Історія з пошуком, фільтром за категорією, **нескінченною пагінацією** і swipe-to-delete
- Аналітика: кругова діаграма за категоріями (SQL `SUM(amount) GROUP BY category`)
- Вхід з PIN-кодом, токен і PIN у **expo-secure-store** (Keychain / Keystore)
- Щоденне нагадування о 20:00, deep link `expensetracker://add` з натискання на сповіщення
- Фонова перевірка бюджету (**expo-background-task**) зі сповіщенням про перевитрату
- Захищений розділ «Бюджет і PIN» з **біометрією** (expo-local-authentication) і PIN як запасним варіантом
- Темна / світла тема, збереження стану навігації та полів після перезапуску

## Стек

| Шар | Технології |
| --- | --- |
| UI | React Native 0.88, Expo SDK 58, react-native-svg, Reanimated + Gesture Handler |
| Навігація | React Navigation 7 (Native Stack + Bottom Tabs), типізовані маршрути, deep links |
| Стан | Zustand (+ persist у AsyncStorage), TanStack Query 5 (+ persist кешу) |
| Дані | expo-sqlite, AsyncStorage, expo-secure-store |
| Мережа | axios, API НБУ `bank.gov.ua`, NetInfo |
| Фон | expo-notifications, expo-background-task, expo-task-manager |
| Тести | Jest (jest-expo), React Native Testing Library |

## Архітектура

```mermaid
flowchart TB
  subgraph UI["UI (screens / components)"]
    Login[LoginScreen]
    Overview[OverviewScreen]
    Add[AddExpenseScreen]
    History[ExpenseHistoryScreen]
    Analytics[AnalyticsScreen]
    Settings[SettingsScreen]
    Security[SecurityScreen]
  end

  subgraph State["Стан"]
    RQ["TanStack Query<br/>(server state + кеш)"]
    ZS["Zustand<br/>(налаштування, користувач)"]
  end

  subgraph Domain["Domain (чисті функції)"]
    Finance["finance.ts<br/>баланс · конвертація · бюджет · валідація"]
  end

  subgraph Data["Data"]
    Repo["ratesRepository<br/>(Offline-First)"]
    SQL[("SQLite<br/>expenses, exchange_rates")]
    AS[("AsyncStorage<br/>налаштування")]
    SS[("SecureStore<br/>PIN, токен")]
    NBU["API НБУ"]
  end

  subgraph Background["Фон"]
    Notif["expo-notifications<br/>щоденне нагадування"]
    Task["expo-background-task<br/>перевірка бюджету"]
  end

  UI --> RQ & ZS
  UI --> Finance
  RQ --> Repo --> NBU
  Repo <--> SQL
  RQ --> SQL
  ZS --> AS
  Login & Security --> SS
  Task --> Repo & SQL & Notif
  Notif -- "deep link expensetracker://add" --> Add
```

Єдине джерело правди для курсів — таблиця `exchange_rates`: мережа лише оновлює кеш, UI завжди читає з БД.

## Структура

```
src/
  api/            nbuApi.ts, ratesRepository.ts, queryClient.ts
  components/     ui, CategoryChips, ExpenseItem, BudgetPieChart
  db/             database.ts (SQLite, CRUD, агрегація), seed.ts
  domain/         types.ts, categories.ts, finance.ts
  hooks/          queries.ts (TanStack Query), useLifecycleLogger.ts
  navigation/     types.ts, AppNavigator.tsx, linking.ts, useAppNavigation.ts
  notifications/  notifications.ts, backgroundTask.ts
  screens/        7 екранів
  services/       secureStorage.ts
  store/          useSettingsStore.ts, useUserStore.ts
  theme/          colors.ts, useTheme.ts
  __tests__/      6 наборів тестів
```

## Запуск

```bash
npm install
npx expo start        # i — iOS Simulator, a — Android, або QR-код у Expo Go
```

Перевірки:

```bash
npm test              # 50 тестів Jest + RNTL
npx tsc --noEmit      # типи
npx expo lint         # ESLint
```

> В Expo Go віддалені push-сповіщення та фонові задачі мають обмеження; локальні сповіщення працюють.
> Для повної перевірки фону використайте development build: `npx expo run:android`.

## Тести

- `finance.test.ts` — баланс, конвертація валют, ліміт бюджету, edge cases (від'ємні суми, нульовий курс, NaN, відсутність курсу)
- `apiService.test.ts` — мапінг відповіді НБУ (мок axios), Offline-First репозиторій (немає інтернету → кеш)
- `useUserStore.test.ts` — AsyncStorage (мок) vs SecureStore, історія входів, PIN
- `LoginScreen.test.tsx`, `AddExpenseScreen.test.tsx` — UI-тести RNTL (введення, валідація, навігація)
- `BudgetProgress.test.tsx` — snapshot-тест

## Автор

Пірус В. О., група КН-42, 2026
