import { getNotificationPermission, requestNotificationPermission } from './scheduler';
import { saveReminderSettings } from './settings';
import type { ReminderSettings } from './reminderPlan';

/** Asks for permission when needed and turns reminders on only if it was granted. */
export async function enableReminders(settings: ReminderSettings) {
  const current = await getNotificationPermission();
  const permission = current === 'granted' ? current : await requestNotificationPermission();
  if (permission === 'granted') await saveReminderSettings({ ...settings, enabled: true });
  return permission;
}
