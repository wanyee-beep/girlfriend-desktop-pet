import type { AnimationConfig, CharacterConfig } from '../types/character'
import type { PetState } from '../types/petState'

export interface ResolvedCharacterAnimation extends AnimationConfig {
  name: string
}

const MINIMUM_FRAME_DURATION_MS = 16

export function resolveStateAnimationName(
  character: CharacterConfig,
  state: PetState,
  variant = 0,
): string {
  const stateAnimation = character.stateAnimations[state]

  if (typeof stateAnimation === 'string') {
    return stateAnimation
  }

  if (stateAnimation.length === 0) {
    return character.defaultAnimation
  }

  const safeVariant = Number.isFinite(variant) ? Math.trunc(variant) : 0
  const index = ((safeVariant % stateAnimation.length) + stateAnimation.length) %
    stateAnimation.length

  return stateAnimation[index]
}

export function resolveCharacterAnimation(
  character: CharacterConfig,
  requestedAnimation?: string,
): ResolvedCharacterAnimation {
  const requestedName = requestedAnimation ?? character.defaultAnimation
  const selectedAnimation =
    character.animations[requestedName] ??
    character.animations[character.defaultAnimation] ??
    Object.values(character.animations)[0]

  if (!selectedAnimation) {
    return {
      name: character.defaultAnimation,
      assetType: 'png-sequence',
      frames: [character.fallbackFrame],
      frameDurationMs: 1000,
      loop: true,
      nextAnimation: character.defaultAnimation,
    }
  }

  return {
    ...selectedAnimation,
    name: character.animations[requestedName]
      ? requestedName
      : character.defaultAnimation,
    frames:
      selectedAnimation.frames.length > 0
        ? selectedAnimation.frames
        : [character.fallbackFrame],
    frameDurationMs: Math.max(
      MINIMUM_FRAME_DURATION_MS,
      selectedAnimation.frameDurationMs,
    ),
  }
}

export function resolveFrameSource(
  frameSource: string | undefined,
  failedSources: ReadonlySet<string>,
  fallbackFrame: string,
): string {
  if (!frameSource || failedSources.has(frameSource)) {
    return fallbackFrame
  }

  return frameSource
}
