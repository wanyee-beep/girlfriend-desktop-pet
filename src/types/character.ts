import type { PetState } from './petState'

export type AnimationAssetType = 'png-sequence' | 'webp-sequence'

export interface AnimationConfig {
  assetType: AnimationAssetType
  frames: readonly string[]
  frameDurationMs: number
  loop: boolean
  nextAnimation: string | null
}

export interface CharacterConfig {
  id: string
  name: string
  defaultAnimation: string
  fallbackFrame: string
  animations: Readonly<Record<string, AnimationConfig>>
  stateAnimations: Readonly<
    Record<PetState, string | readonly string[]>
  >
}
