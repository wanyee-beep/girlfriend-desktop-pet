export type SoundEffectId = 'click' | 'happy' | 'sleep' | 'wake'

export interface SoundEffectConfig {
  durationMs: number
  frequencies: readonly number[]
  volumeMultiplier: number
}
