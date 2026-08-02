export const DESKTOP_PET_SCALE_OPTIONS = [0.75, 1, 1.25, 1.5] as const

export type DesktopPetScale = (typeof DESKTOP_PET_SCALE_OPTIONS)[number]

export interface WindowPosition {
  x: number
  y: number
  displayId: number | null
}

export interface DesktopPetSettings {
  settingsVersion: number
  windowPosition: WindowPosition | null
  scale: DesktopPetScale
  soundEnabled: boolean
  soundVolume: number
  bubblesEnabled: boolean
  animationEnabled: boolean
  launchAtLogin: boolean
  autoSleepEnabled: boolean
  autoSleepAfterMinutes: number
  alwaysOnTop: boolean
  characterName: string
  userNickname: string
}

export type DesktopPetSettingsUpdate = Partial<
  Omit<DesktopPetSettings, 'settingsVersion'>
>
