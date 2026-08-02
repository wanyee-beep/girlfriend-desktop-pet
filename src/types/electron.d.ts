import type {
  DesktopPetSettings,
  DesktopPetSettingsUpdate,
} from './settings'
import type { Reminder, ReminderDraft, ReminderUpdate } from './reminder'

export {}

declare global {
  interface Window {
    desktopPet: {
      runtimeVersions: Readonly<{
        chrome: string
        electron: string
      }>
      dailyGreeting: Readonly<{
        claimForDate: (dateKey: string) => Promise<boolean>
      }>
      contextMenu: Readonly<{
        open: () => void
        getState: () => Promise<{
          animationPaused: boolean
          bubblesVisible: boolean
        }>
      }>
      settings: Readonly<{
        get: () => Promise<DesktopPetSettings>
        update: (
          update: DesktopPetSettingsUpdate,
        ) => Promise<DesktopPetSettings>
        reset: () => Promise<DesktopPetSettings>
        onChanged: (
          listener: (settings: DesktopPetSettings) => void,
        ) => () => void
      }>
      settingsWindow: Readonly<{
        close: () => void
      }>
      reminders: Readonly<{
        get: () => Promise<Reminder[]>
        create: (draft: ReminderDraft) => Promise<Reminder | null>
        update: (id: string, update: ReminderUpdate) => Promise<Reminder[] | null>
        delete: (id: string) => Promise<Reminder[] | null>
        onChanged: (listener: (reminders: Reminder[]) => void) => () => void
        onTriggered: (listener: (reminder: Reminder) => void) => () => void
      }>
      windowDrag: Readonly<{
        start: (position: { x: number; y: number }) => void
        move: (position: { x: number; y: number }) => void
        end: () => void
      }>
      diagnostics: Readonly<{
        reportRendererError: (context: string, message: string) => void
        reportAssetLoadFailure: () => void
      }>
    }
  }
}
