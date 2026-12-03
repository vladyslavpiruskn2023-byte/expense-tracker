# Rules.md — правила для AI-асистента (Agentic AI)

1. Завжди використовуй React Native (Expo SDK 58).
2. Використовуй TypeScript у строгому режимі (`strict: true`), без `any`.
3. Використовуй функціональні компоненти (Functional Components) та Hooks.
4. Стилі — лише через `StyleSheet.create` і кольори з `src/theme` (Material 3, темна тема за замовчуванням).
5. Навігація — React Navigation з типізацією `RootStackParamList`; жодних нетипізованих `navigate`.
6. Конфіденційні дані (PIN, токени) — тільки в `expo-secure-store`; налаштування — в AsyncStorage; витрати — в SQLite.
7. Серверний стан — TanStack Query, клієнтський — Zustand. Не дублюй дані між ними.
8. Бізнес-логіку (гроші, валюти, бюджет) пиши чистими функціями в `src/domain` — її легко тестувати.
9. Суми зберігай у гривнях, округлюй до копійок через `roundMoney`.
10. Інтерфейс і повідомлення — українською.
11. Завжди пиши тести для компонентів, використовуючи React Native Testing Library, а для бізнес-логіки — unit-тести Jest.
12. Перед завершенням задачі: `npx tsc --noEmit`, `npx expo lint`, `npm test` мають проходити без помилок.
