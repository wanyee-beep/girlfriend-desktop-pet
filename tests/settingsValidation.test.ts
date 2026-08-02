import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_SETTINGS } from '../src/config/defaultSettings'
import { normalizeDesktopPetSettings } from '../src/services/settingsValidation'

test('invalid settings recover to safe defaults', () => {
  const settings = normalizeDesktopPetSettings({
    scale: 9,
    soundVolume: 3,
    autoSleepAfterMinutes: 0,
    characterName: '   ',
    windowPosition: { x: Number.NaN, y: 8 },
  })

  assert.equal(settings.scale, DEFAULT_SETTINGS.scale)
  assert.equal(settings.soundVolume, 1)
  assert.equal(settings.autoSleepAfterMinutes, 1)
  assert.equal(settings.characterName, DEFAULT_SETTINGS.characterName)
  assert.equal(settings.windowPosition, null)
})
