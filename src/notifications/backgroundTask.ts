import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import { getRates } from '../api/ratesRepository';
import { getExpensesSince } from '../db/database';
import { budgetStatus, formatMoney, startOfMonth, totalSpent } from '../domain/finance';
import { useSettingsStore } from '../store/useSettingsStore';
import { showBudgetAlert } from './notifications';

export const BUDGET_TASK = 'budget-check-task';

/**
 * Фонова задача (визначається на верхньому рівні модуля, до рендеру React):
 * 1) оновлює курси НБУ в локальному кеші;
 * 2) перевіряє витрати місяця проти бюджету і шле сповіщення раз на добу.
 */
export async function runBudgetCheck(now = new Date()): Promise<'alerted' | 'ok'> {
  await getRates().catch(() => undefined);
  await useSettingsStore.persist.rehydrate();
  const { monthlyBudget, lastBudgetAlertDay, markBudgetAlert } = useSettingsStore.getState();
  const spent = totalSpent(await getExpensesSince(startOfMonth(now)));
  const status = budgetStatus(monthlyBudget, spent);
  const today = now.toISOString().slice(0, 10);
  if ((status === 'warning' || status === 'exceeded') && lastBudgetAlertDay !== today) {
    await showBudgetAlert(
      status === 'exceeded' ? 'Бюджет перевищено ⚠️' : 'Бюджет майже вичерпано',
      `Витрачено ${formatMoney(spent)} з ${formatMoney(monthlyBudget)} цього місяця.`,
    );
    markBudgetAlert(today);
    return 'alerted';
  }
  return 'ok';
}

TaskManager.defineTask(BUDGET_TASK, async () => {
  try {
    await runBudgetCheck();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('[BackgroundTask] failed', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBudgetTask() {
  const status = await BackgroundTask.getStatusAsync();
  if (status === BackgroundTask.BackgroundTaskStatus.Restricted) return false;
  if (!(await TaskManager.isTaskRegisteredAsync(BUDGET_TASK))) {
    await BackgroundTask.registerTaskAsync(BUDGET_TASK, { minimumInterval: 15 });
  }
  return true;
}

export async function unregisterBudgetTask() {
  if (await TaskManager.isTaskRegisteredAsync(BUDGET_TASK)) {
    await BackgroundTask.unregisterTaskAsync(BUDGET_TASK);
  }
}

export const triggerBudgetTaskForTesting = () => BackgroundTask.triggerTaskWorkerForTestingAsync();
