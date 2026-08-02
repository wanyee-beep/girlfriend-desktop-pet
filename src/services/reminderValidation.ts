import { REMINDER_TYPES, type Reminder, type ReminderDraft, type ReminderType } from '../types/reminder'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

const DEFAULT_TITLES: Readonly<Record<ReminderType, string>> = {
  water: '该喝口水啦～',
  rest: '休息一下，看看远处吧～',
  meal: '到吃饭时间啦，记得好好吃饭。',
  custom: '提醒时间到啦～',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeType(value: unknown): ReminderType {
  return REMINDER_TYPES.includes(value as ReminderType)
    ? (value as ReminderType)
    : 'custom'
}

function normalizeTitle(value: unknown, type: ReminderType): string {
  if (typeof value !== 'string') {
    return DEFAULT_TITLES[type]
  }

  return value.trim().slice(0, 60) || DEFAULT_TITLES[type]
}

export function isReminderTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value)
}

export function normalizeReminderDraft(value: unknown): ReminderDraft | null {
  if (!isRecord(value) || !isReminderTime(value.time)) {
    return null
  }

  const type = normalizeType(value.type)
  return {
    enabled: typeof value.enabled === 'boolean' ? value.enabled : true,
    repeat: typeof value.repeat === 'boolean' ? value.repeat : false,
    time: value.time,
    title: normalizeTitle(value.title, type),
    type,
  }
}

export function normalizeReminder(value: unknown): Reminder | null {
  if (!isRecord(value) || typeof value.id !== 'string' || !value.id) {
    return null
  }

  const draft = normalizeReminderDraft(value)
  if (!draft) {
    return null
  }

  return {
    ...draft,
    enabled: draft.enabled ?? true,
    id: value.id,
    lastTriggeredDate:
      typeof value.lastTriggeredDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.lastTriggeredDate)
        ? value.lastTriggeredDate
        : null,
  }
}
