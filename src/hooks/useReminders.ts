import { useCallback, useEffect, useState } from 'react'
import type { Reminder, ReminderDraft, ReminderUpdate } from '../types/reminder'

export function useReminders() {
  const [reminders, setReminders] = useState<Reminder[]>([])

  useEffect(() => {
    let active = true
    const removeListener = window.desktopPet.reminders.onChanged((value) => {
      setReminders(value)
    })

    void window.desktopPet.reminders.get().then((value) => {
      if (active) {
        setReminders(value)
      }
    })

    return () => {
      active = false
      removeListener()
    }
  }, [])

  const createReminder = useCallback(async (draft: ReminderDraft) => {
    const reminder = await window.desktopPet.reminders.create(draft)
    if (reminder) {
      setReminders((current) => [...current, reminder])
    }
    return reminder
  }, [])

  const updateReminder = useCallback(
    async (id: string, update: ReminderUpdate) => {
      const nextReminders = await window.desktopPet.reminders.update(id, update)
      if (nextReminders) {
        setReminders(nextReminders)
      }
      return nextReminders
    },
    [],
  )

  const deleteReminder = useCallback(async (id: string) => {
    const nextReminders = await window.desktopPet.reminders.delete(id)
    if (nextReminders) {
      setReminders(nextReminders)
    }
    return nextReminders
  }, [])

  return { createReminder, deleteReminder, reminders, updateReminder }
}
