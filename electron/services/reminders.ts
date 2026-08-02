import { randomUUID } from 'node:crypto'
import Store from 'electron-store'
import {
  normalizeReminder,
  normalizeReminderDraft,
} from '../../src/services/reminderValidation'
import type { Reminder, ReminderUpdate } from '../../src/types/reminder'

interface ReminderStoreSchema {
  reminders: Reminder[]
}

const reminderStore = new Store<ReminderStoreSchema>({
  name: 'reminders',
  clearInvalidConfig: true,
  defaults: { reminders: [] },
})

function persistReminders(reminders: Reminder[]): Reminder[] {
  reminderStore.set('reminders', reminders)
  return reminders
}

export function getReminders(): Reminder[] {
  const reminders = reminderStore
    .get('reminders')
    .map(normalizeReminder)
    .filter((reminder): reminder is Reminder => reminder !== null)

  return persistReminders(reminders)
}

export function createReminder(value: unknown): Reminder | null {
  const draft = normalizeReminderDraft(value)
  if (!draft) {
    return null
  }

  const reminder: Reminder = {
    ...draft,
    enabled: draft.enabled ?? true,
    id: randomUUID(),
    lastTriggeredDate: null,
  }
  persistReminders([...getReminders(), reminder])
  return reminder
}

export function updateReminder(id: unknown, update: unknown): Reminder[] | null {
  if (
    typeof id !== 'string' ||
    !id ||
    typeof update !== 'object' ||
    update === null ||
    Array.isArray(update)
  ) {
    return null
  }

  const reminders = getReminders()
  const current = reminders.find((reminder) => reminder.id === id)
  if (!current) {
    return null
  }

  const source = update as Record<string, unknown>
  const allowedUpdate: ReminderUpdate = {
    ...(typeof source.enabled === 'boolean' ? { enabled: source.enabled } : {}),
    ...(typeof source.repeat === 'boolean' ? { repeat: source.repeat } : {}),
    ...(typeof source.time === 'string' ? { time: source.time } : {}),
    ...(typeof source.title === 'string' ? { title: source.title } : {}),
  }
  const candidate = { ...current, ...allowedUpdate }
  const normalized = normalizeReminder(candidate)
  if (!normalized) {
    return null
  }

  return persistReminders(
    reminders.map((reminder) => (reminder.id === id ? normalized : reminder)),
  )
}

export function deleteReminder(id: unknown): Reminder[] | null {
  if (typeof id !== 'string' || !id) {
    return null
  }

  const reminders = getReminders()
  if (!reminders.some((reminder) => reminder.id === id)) {
    return null
  }

  return persistReminders(reminders.filter((reminder) => reminder.id !== id))
}

export function claimDueReminders(now: Date): Reminder[] {
  const dateKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  const time = now.toTimeString().slice(0, 5)
  const reminders = getReminders()
  const dueReminders = reminders.filter(
    (reminder) =>
      reminder.enabled &&
      reminder.time === time &&
      reminder.lastTriggeredDate !== dateKey,
  )

  if (dueReminders.length === 0) {
    return []
  }

  persistReminders(
    reminders.map((reminder) => {
      if (!dueReminders.some((dueReminder) => dueReminder.id === reminder.id)) {
        return reminder
      }

      return {
        ...reminder,
        enabled: reminder.repeat ? reminder.enabled : false,
        lastTriggeredDate: dateKey,
      }
    }),
  )

  return dueReminders
}
