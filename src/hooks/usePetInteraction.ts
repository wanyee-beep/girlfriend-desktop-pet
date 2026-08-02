import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import type { PetInteraction } from '../types/petInteraction'

const DEFAULT_SINGLE_CLICK_DELAY_MS = 300
const DEFAULT_INTERACTION_COOLDOWN_MS = 400

interface PetInteractionOptions {
  clickVariantCount: number
  onInteraction: (interaction: PetInteraction) => void
  random?: () => number
  singleClickDelayMs?: number
  cooldownMs?: number
}

export function usePetInteraction({
  clickVariantCount,
  onInteraction,
  random = Math.random,
  singleClickDelayMs = DEFAULT_SINGLE_CLICK_DELAY_MS,
  cooldownMs = DEFAULT_INTERACTION_COOLDOWN_MS,
}: PetInteractionOptions) {
  const pendingSingleClickRef = useRef<number | null>(null)
  const lastInteractionAtRef = useRef(Number.NEGATIVE_INFINITY)
  const onInteractionRef = useRef(onInteraction)

  useEffect(() => {
    onInteractionRef.current = onInteraction
  }, [onInteraction])

  const clearPendingSingleClick = useCallback(() => {
    if (pendingSingleClickRef.current === null) {
      return
    }

    window.clearTimeout(pendingSingleClickRef.current)
    pendingSingleClickRef.current = null
  }, [])

  useEffect(() => clearPendingSingleClick, [clearPendingSingleClick])

  const emitInteraction = useCallback(
    (interaction: PetInteraction) => {
      if (
        interaction.occurredAt - lastInteractionAtRef.current <
        cooldownMs
      ) {
        return
      }

      lastInteractionAtRef.current = interaction.occurredAt
      onInteractionRef.current(interaction)
    },
    [cooldownMs],
  )

  const onClick = useCallback(
    (event: ReactMouseEvent<HTMLElement>) => {
      if (event.detail === 1) {
        clearPendingSingleClick()
        pendingSingleClickRef.current = window.setTimeout(() => {
          pendingSingleClickRef.current = null
          const boundedVariantCount = Math.max(1, clickVariantCount)
          const randomValue = Math.min(Math.max(random(), 0), 0.999999)

          emitInteraction({
            kind: 'single',
            animationVariant: Math.floor(randomValue * boundedVariantCount),
            dialogueCategory: 'clicked',
            occurredAt: Date.now(),
          })
        }, singleClickDelayMs)
        return
      }

      clearPendingSingleClick()

      if (event.detail === 2) {
        emitInteraction({
          kind: 'double',
          animationVariant: 0,
          dialogueCategory: 'happy',
          occurredAt: Date.now(),
        })
      }
    },
    [
      clearPendingSingleClick,
      clickVariantCount,
      emitInteraction,
      random,
      singleClickDelayMs,
    ],
  )

  return { interactionHandlers: { onClick } }
}
