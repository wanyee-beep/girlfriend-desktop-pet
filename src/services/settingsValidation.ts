import {
  CURRENT_SETTINGS_VERSION,
  DEFAULT_SETTINGS,
} from '../config/defaultSettings'
import {
  DESKTOP_PET_SCALE_OPTIONS,
  type DesktopPetScale,
  type DesktopPetSettings,
  type WindowPosition,
} from '../types/settings'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizeBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function normalizeText(value: unknown, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback
  }

  const normalized = value.trim().slice(0, 40)
  return normalized || fallback
}

function normalizeWindowPosition(value: unknown): WindowPosition | null {
  if (!isRecord(value)) {
    return null
  }

  const { x, y } = value
  if (
    typeof x !== 'number' ||
    typeof y !== 'number' ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {
    return null
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    displayId:
      typeof value.displayId === 'number' && Number.isFinite(value.displayId)
        ? Math.round(value.displayId)
        : null,
  }
}

function normalizeScale(value: unknown): DesktopPetScale {
  return DESKTOP_PET_SCALE_OPTIONS.includes(value as DesktopPetScale)
    ? (value as DesktopPetScale)
    : DEFAULT_SETTINGS.scale
}

function normalizeSoundVolume(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SETTINGS.soundVolume
  }

  return Math.round(Math.min(1, Math.max(0, value)) * 100) / 100
}

function normalizeAutoSleepMinutes(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SETTINGS.autoSleepAfterMinutes
  }

  return Math.min(24 * 60, Math.max(1, Math.round(value)))
}

export function normalizeDesktopPetSettings(
  input: unknown,
): DesktopPetSettings {
  const source = isRecord(input) ? input : {}

  return {
    settingsVersion: CURRENT_SETTINGS_VERSION,
    windowPosition: normalizeWindowPosition(source.windowPosition),
    scale: normalizeScale(source.scale),
    soundEnabled: normalizeBoolean(
      source.soundEnabled,
      DEFAULT_SETTINGS.soundEnabled,
    ),
    soundVolume: normalizeSoundVolume(source.soundVolume),
    bubblesEnabled: normalizeBoolean(
      source.bubblesEnabled,
      DEFAULT_SETTINGS.bubblesEnabled,
    ),
    animationEnabled: normalizeBoolean(
      source.animationEnabled,
      DEFAULT_SETTINGS.animationEnabled,
    ),
    launchAtLogin: normalizeBoolean(
      source.launchAtLogin,
      DEFAULT_SETTINGS.launchAtLogin,
    ),
    autoSleepEnabled: normalizeBoolean(
      source.autoSleepEnabled,
      DEFAULT_SETTINGS.autoSleepEnabled,
    ),
    autoSleepAfterMinutes: normalizeAutoSleepMinutes(
      source.autoSleepAfterMinutes,
    ),
    alwaysOnTop: normalizeBoolean(
      source.alwaysOnTop,
      DEFAULT_SETTINGS.alwaysOnTop,
    ),
    characterName: normalizeText(
      source.characterName,
      DEFAULT_SETTINGS.characterName,
    ),
    userNickname: normalizeText(
      source.userNickname,
      DEFAULT_SETTINGS.userNickname,
    ),
  }
}
