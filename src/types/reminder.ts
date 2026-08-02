export const REMINDER_TYPES = ['water', 'rest', 'meal', 'custom'] as const

export type ReminderType = (typeof REMINDER_TYPES)[number]

export interface Reminder {
  enabled: boolean
  id: string
  lastTriggeredDate: string | null
  repeat: boolean
  time: string
  title: string
  type: ReminderType
}

export interface ReminderDraft {
  enabled?: boolean
  repeat: boolean
  time: string
  title: string
  type: ReminderType
}

export type ReminderUpdate = Partial<Omit<Reminder, 'id' | 'lastTriggeredDate'>>
