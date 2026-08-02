import type { SoundEffectConfig, SoundEffectId } from '../types/sound'

export const SOUND_EFFECTS: Readonly<Record<SoundEffectId, SoundEffectConfig>> = {
  click: {
    durationMs: 90,
    frequencies: [660],
    volumeMultiplier: 0.5,
  },
  happy: {
    durationMs: 150,
    frequencies: [523, 784],
    volumeMultiplier: 0.46,
  },
  sleep: {
    durationMs: 180,
    frequencies: [330],
    volumeMultiplier: 0.32,
  },
  wake: {
    durationMs: 160,
    frequencies: [440, 659],
    volumeMultiplier: 0.4,
  },
}
