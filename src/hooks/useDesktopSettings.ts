import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_SETTINGS } from '../config/defaultSettings'
import { normalizeDesktopPetSettings } from '../services/settingsValidation'
import type {
  DesktopPetSettings,
  DesktopPetSettingsUpdate,
} from '../types/settings'

export function useDesktopSettings() {
  const [settings, setSettings] =
    useState<DesktopPetSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    let active = true
    const removeListener = window.desktopPet.settings.onChanged((value) => {
      setSettings(normalizeDesktopPetSettings(value))
    })

    void window.desktopPet.settings.get().then((value) => {
      if (active) {
        setSettings(normalizeDesktopPetSettings(value))
      }
    })

    return () => {
      active = false
      removeListener()
    }
  }, [])

  const updateSettings = useCallback(
    async (update: DesktopPetSettingsUpdate) => {
      setSettings((current) =>
        normalizeDesktopPetSettings({ ...current, ...update }),
      )

      try {
        const nextSettings = await window.desktopPet.settings.update(update)
        const normalized = normalizeDesktopPetSettings(nextSettings)
        setSettings(normalized)
        return normalized
      } catch (error) {
        const storedSettings = await window.desktopPet.settings.get()
        setSettings(normalizeDesktopPetSettings(storedSettings))
        throw error
      }
    },
    [],
  )

  const resetSettings = useCallback(async () => {
    const nextSettings = await window.desktopPet.settings.reset()
    const normalized = normalizeDesktopPetSettings(nextSettings)
    setSettings(normalized)
    return normalized
  }, [])

  return { resetSettings, settings, updateSettings }
}
