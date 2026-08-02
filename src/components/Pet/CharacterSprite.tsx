import { useMemo, type ImgHTMLAttributes } from 'react'
import { resolveCharacterAnimation } from '../../services/characterAssets'
import type { CharacterConfig } from '../../types/character'
import { AnimationPlayer } from './AnimationPlayer'

interface CharacterSpriteProps
  extends Omit<
    ImgHTMLAttributes<HTMLImageElement>,
    'src' | 'onError' | 'onLoad'
  > {
  character: CharacterConfig
  animationName?: string
  paused?: boolean
  onAnimationComplete?: (animationName: string) => void
}

export function CharacterSprite({
  character,
  animationName,
  paused,
  onAnimationComplete,
  ...imageProps
}: CharacterSpriteProps) {
  const animation = useMemo(
    () => resolveCharacterAnimation(character, animationName),
    [animationName, character],
  )

  return (
    <AnimationPlayer
      {...imageProps}
      animationId={animation.name}
      frames={animation.frames}
      frameDurationMs={animation.frameDurationMs}
      loop={animation.loop}
      fallbackFrame={character.fallbackFrame}
      paused={paused}
      onComplete={() => onAnimationComplete?.(animation.name)}
    />
  )
}
