import {
  contextBridge,
  ipcRenderer,
  type IpcRendererEvent,
} from 'electron'
import { IPC_CHANNELS } from './ipc/channels'
import type {
  DesktopPetSettings,
  DesktopPetSettingsUpdate,
} from '../src/types/settings'
import type { Reminder, ReminderDraft, ReminderUpdate } from '../src/types/reminder'

interface ScreenPoint {
  x: number
  y: number
}

const runtimeVersions = Object.freeze({
  chrome: process.versions.chrome,
  electron: process.versions.electron,
})

interface DesktopMenuState {
  animationPaused: boolean
  bubblesVisible: boolean
}

function getSafeErrorMessage(error: unknown): string {
  const message = error instanceof Error
    ? error.message
    : typeof error === 'string'
      ? error
      : 'Unknown renderer error'
  return message.replace(/[\r\n]+/g, ' ').slice(0, 500)
}

function reportRendererError(context: string, error: unknown): void {
  ipcRenderer.send(
    IPC_CHANNELS.diagnosticsRendererError,
    context.slice(0, 80),
    getSafeErrorMessage(error),
  )
}

function invoke<T>(channel: string, ...args: unknown[]): Promise<T> {
  return ipcRenderer.invoke(channel, ...args).catch((error: unknown) => {
    reportRendererError('ipc-invoke-failed', error)
    throw error
  }) as Promise<T>
}

contextBridge.exposeInMainWorld('desktopPet', {
  runtimeVersions,
  dailyGreeting: Object.freeze({
    claimForDate: (dateKey: string): Promise<boolean> =>
      invoke(IPC_CHANNELS.greetingClaimForDate, dateKey),
  }),
  contextMenu: Object.freeze({
    open: () => ipcRenderer.send(IPC_CHANNELS.contextMenuOpen),
    getState: (): Promise<DesktopMenuState> =>
      invoke(IPC_CHANNELS.contextMenuGetState),
  }),
  settings: Object.freeze({
    get: (): Promise<DesktopPetSettings> =>
      invoke(IPC_CHANNELS.settingsGet),
    update: (
      update: DesktopPetSettingsUpdate,
    ): Promise<DesktopPetSettings> =>
      invoke(IPC_CHANNELS.settingsUpdate, update),
    reset: (): Promise<DesktopPetSettings> =>
      invoke(IPC_CHANNELS.settingsReset),
    onChanged: (listener: (settings: DesktopPetSettings) => void) => {
      const handler = (_event: IpcRendererEvent, value: DesktopPetSettings) =>
        listener(value)
      ipcRenderer.on(IPC_CHANNELS.settingsChanged, handler)
      return () => ipcRenderer.removeListener(IPC_CHANNELS.settingsChanged, handler)
    },
  }),
  settingsWindow: Object.freeze({
    close: () => ipcRenderer.send(IPC_CHANNELS.settingsWindowClose),
  }),
  reminders: Object.freeze({
    get: (): Promise<Reminder[]> => invoke(IPC_CHANNELS.remindersGet),
    create: (draft: ReminderDraft): Promise<Reminder | null> =>
      invoke(IPC_CHANNELS.remindersCreate, draft),
    update: (id: string, update: ReminderUpdate): Promise<Reminder[] | null> =>
      invoke(IPC_CHANNELS.remindersUpdate, id, update),
    delete: (id: string): Promise<Reminder[] | null> =>
      invoke(IPC_CHANNELS.remindersDelete, id),
    onChanged: (listener: (reminders: Reminder[]) => void) => {
      const handler = (_event: IpcRendererEvent, value: Reminder[]) => listener(value)
      ipcRenderer.on(IPC_CHANNELS.remindersChanged, handler)
      return () => ipcRenderer.removeListener(IPC_CHANNELS.remindersChanged, handler)
    },
    onTriggered: (listener: (reminder: Reminder) => void) => {
      const handler = (_event: IpcRendererEvent, value: Reminder) => listener(value)
      ipcRenderer.on(IPC_CHANNELS.reminderTriggered, handler)
      return () => ipcRenderer.removeListener(IPC_CHANNELS.reminderTriggered, handler)
    },
  }),
  windowDrag: Object.freeze({
    start: (position: ScreenPoint) => {
      ipcRenderer.send(IPC_CHANNELS.windowDragStart, position)
    },
    move: (position: ScreenPoint) => {
      ipcRenderer.send(IPC_CHANNELS.windowDragMove, position)
    },
    end: () => {
      ipcRenderer.send(IPC_CHANNELS.windowDragEnd)
    },
  }),
  diagnostics: Object.freeze({
    reportRendererError: (context: string, message: string) => {
      reportRendererError(context, message)
    },
    reportAssetLoadFailure: () => {
      ipcRenderer.send(IPC_CHANNELS.diagnosticsAssetLoadFailed)
    },
  }),
})
