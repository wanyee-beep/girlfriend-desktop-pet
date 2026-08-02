import type { DesktopPetSettings } from '../types/settings'

export const CURRENT_SETTINGS_VERSION = 1

export const DEFAULT_SETTINGS: DesktopPetSettings = {
  settingsVersion: CURRENT_SETTINGS_VERSION,
  windowPosition: null,
  scale: 1,
  soundEnabled: true,
  soundVolume: 0.45,
  bubblesEnabled: true,
  animationEnabled: true,
  launchAtLogin: false,
  autoSleepEnabled: true,
  autoSleepAfterMinutes: 10,
  alwaysOnTop: true,
  characterName: '女朋友桌宠',
  userNickname: '你',
}
