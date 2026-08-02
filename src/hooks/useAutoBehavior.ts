import { useCallback, useEffect, useRef } from 'react'
import {
  autoBehaviorConfig,
  type AutoBehaviorConfig,
} from '../config/autoBehavior'
import {
  getAutoBehaviorDecision,
  getRandomIdleInterval,
} from '../services/autoBehavior'
import type {
  IdleBehaviorState,
  PetEvent,
  PetState,
} from '../types/petState'

interface AutoBehaviorOptions {
  enabled?: boolean
  petState: PetState
  sendPetEvent: (event: PetEvent) => void
  onIdleBehavior?: (state: IdleBehaviorState) => void
  config?: AutoBehaviorConfig
  random?: () => number
}

export function useAutoBehavior({
  enabled = true,
  petState,
  sendPetEvent,
  onIdleBehavior,
  config = autoBehaviorConfig,
  random = Math.random,
}: AutoBehaviorOptions) {
  const lastInteractionAtRef = useRef<number | null>(null)
  const nextIdleBehaviorAtRef = useRef<number | null>(null)
  const interactionActiveRef = useRef(false)
  const previousIdleBehaviorRef = useRef<IdleBehaviorState | null>(null)
  const petStateRef = useRef(petState)
  const sendPetEventRef = useRef(sendPetEvent)
  const onIdleBehaviorRef = useRef(onIdleBehavior)

  useEffect(() => {
    petStateRef.current = petState
  }, [petState])

  useEffect(() => {
    sendPetEventRef.current = sendPetEvent
  }, [sendPetEvent])

  useEffect(() => {
    onIdleBehaviorRef.current = onIdleBehavior
  }, [onIdleBehavior])

  const recordUserInteraction = useCallback(() => {
    const now = Date.now()
    lastInteractionAtRef.current = now
    nextIdleBehaviorAtRef.current = now + config.initialIdleDelayMs
  }, [config.initialIdleDelayMs])

  const beginUserInteraction = useCallback(() => {
    interactionActiveRef.current = true
    recordUserInteraction()
  }, [recordUserInteraction])

  const endUserInteraction = useCallback(() => {
    interactionActiveRef.current = false
    recordUserInteraction()
  }, [recordUserInteraction])

  useEffect(() => {
    const startedAt = Date.now()
    lastInteractionAtRef.current ??= startedAt
    nextIdleBehaviorAtRef.current ??=
      startedAt + config.initialIdleDelayMs

    const intervalId = window.setInterval(() => {
      if (!enabled) {
        return
      }

      const now = Date.now()
      const decision = getAutoBehaviorDecision({
        now,
        lastInteractionAt: lastInteractionAtRef.current ?? now,
        nextIdleBehaviorAt:
          nextIdleBehaviorAtRef.current ?? now + config.initialIdleDelayMs,
        interactionActive: interactionActiveRef.current,
        petState: petStateRef.current,
        config,
        previousIdleBehavior: previousIdleBehaviorRef.current,
        random,
      })

      switch (decision.type) {
        case 'idle-behavior':
          previousIdleBehaviorRef.current = decision.state
          nextIdleBehaviorAtRef.current =
            now + getRandomIdleInterval(config, random)
          sendPetEventRef.current({
            type: 'AUTO_BEHAVIOR',
            state: decision.state,
          })
          onIdleBehaviorRef.current?.(decision.state)
          break
        case 'become-sleepy':
          sendPetEventRef.current({ type: 'BECOME_SLEEPY' })
          break
        case 'fall-asleep':
          sendPetEventRef.current({ type: 'FALL_ASLEEP' })
          break
        case 'none':
          break
      }
    }, config.checkIntervalMs)

    return () => window.clearInterval(intervalId)
  }, [config, enabled, random])

  return {
    beginUserInteraction,
    endUserInteraction,
    recordUserInteraction,
  }
}
