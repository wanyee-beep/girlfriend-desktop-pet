import Store from 'electron-store'
import { DEFAULT_SETTINGS } from '../../src/config/defaultSettings'
import { normalizeDesktopPetSettings } from '../../src/services/settingsValidation'
import type {
  DesktopPetSettings,
  DesktopPetSettingsUpdate,
  WindowPosition,
} from '../../src/types/settings'

interface SettingsSchema extends DesktopPetSettings {
  lastGreetingDate: string | null
}

const settings = new Store<SettingsSchema>({
  name: 'settings',
  clearInvalidConfig: true,
  defaults: {
    ...DEFAULT_SETTINGS,
    lastGreetingDate: null,
  },
})

const LOCAL_DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function persistDesktopPetSettings(value: DesktopPetSettings): void {
  const lastGreetingDate = settings.get('lastGreetingDate')
  settings.set({
    ...value,
    lastGreetingDate:
      typeof lastGreetingDate === 'string' ? lastGreetingDate : null,
  })
}

export function getDesktopPetSettings(): DesktopPetSettings {
  const normalized = normalizeDesktopPetSettings(settings.store)
  persistDesktopPetSettings(normalized)
  return normalized
}

export function updateDesktopPetSettings(
  update: unknown,
): DesktopPetSettings {
  const current = getDesktopPetSettings()
  const candidate =
    typeof update === 'object' && update !== null && !Array.isArray(update)
      ? { ...current, ...(update as DesktopPetSettingsUpdate) }
      : current
  const normalized = normalizeDesktopPetSettings(candidate)

  persistDesktopPetSettings(normalized)
  return normalized
}

export function resetDesktopPetSettings(): DesktopPetSettings {
  const lastGreetingDate = settings.get('lastGreetingDate')
  settings.store = {
    ...DEFAULT_SETTINGS,
    lastGreetingDate:
      typeof lastGreetingDate === 'string' ? lastGreetingDate : null,
  }
  return { ...DEFAULT_SETTINGS }
}

export function getStoredWindowPosition(): WindowPosition | null {
  return getDesktopPetSettings().windowPosition
}

export function setStoredWindowPosition(position: WindowPosition): void {
  updateDesktopPetSettings({ windowPosition: position })
}

export function claimGreetingForDate(dateKey: unknown): boolean {
  if (typeof dateKey !== 'string' || !LOCAL_DATE_KEY_PATTERN.test(dateKey)) {
    return false
  }

  if (settings.get('lastGreetingDate') === dateKey) {
    return false
  }

  settings.set('lastGreetingDate', dateKey)
  return true
}
