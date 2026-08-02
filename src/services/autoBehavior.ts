import type { AutoBehaviorConfig } from '../config/autoBehavior'
import type { IdleBehaviorState, PetState } from '../types/petState'

export type AutoBehaviorDecision =
  | { type: 'none' }
  | { type: 'idle-behavior'; state: IdleBehaviorState }
  | { type: 'become-sleepy' }
  | { type: 'fall-asleep' }

interface AutoBehaviorDecisionInput {
  now: number
  lastInteractionAt: number
  nextIdleBehaviorAt: number
  interactionActive: boolean
  petState: PetState
  config: AutoBehaviorConfig
  previousIdleBehavior: IdleBehaviorState | null
  random?: () => number
}

const USER_CONTROLLED_STATES: ReadonlySet<PetState> = new Set([
  'clicked',
  'happy',
  'dragging',
  'waking',
])

export function chooseIdleBehavior(
  candidates: readonly IdleBehaviorState[],
  previousBehavior: IdleBehaviorState | null,
  random: () => number = Math.random,
): IdleBehaviorState | null {
  if (candidates.length === 0) {
    return null
  }

  const availableCandidates =
    candidates.length > 1
      ? candidates.filter((candidate) => candidate !== previousBehavior)
      : candidates
  const randomValue = Math.min(Math.max(random(), 0), 0.999999)

  return availableCandidates[
    Math.floor(randomValue * availableCandidates.length)
  ]
}

export function getRandomIdleInterval(
  config: AutoBehaviorConfig,
  random: () => number = Math.random,
): number {
  const minimum = Math.min(
    config.idleBehaviorIntervalMinMs,
    config.idleBehaviorIntervalMaxMs,
  )
  const maximum = Math.max(
    config.idleBehaviorIntervalMinMs,
    config.idleBehaviorIntervalMaxMs,
  )
  const randomValue = Math.min(Math.max(random(), 0), 0.999999)

  return minimum + Math.floor(randomValue * (maximum - minimum + 1))
}

export function getAutoBehaviorDecision({
  now,
  lastInteractionAt,
  nextIdleBehaviorAt,
  interactionActive,
  petState,
  config,
  previousIdleBehavior,
  random = Math.random,
}: AutoBehaviorDecisionInput): AutoBehaviorDecision {
  if (
    interactionActive ||
    USER_CONTROLLED_STATES.has(petState) ||
    petState === 'sleeping'
  ) {
    return { type: 'none' }
  }

  const inactiveDuration = Math.max(0, now - lastInteractionAt)

  if (
    inactiveDuration >= config.sleepAfterMs &&
    (petState === 'idle' || petState === 'sleepy')
  ) {
    return { type: 'fall-asleep' }
  }

  if (
    inactiveDuration >= config.sleepyAfterMs &&
    petState === 'idle'
  ) {
    return { type: 'become-sleepy' }
  }

  if (petState === 'idle' && now >= nextIdleBehaviorAt) {
    const state = chooseIdleBehavior(
      config.idleBehaviors,
      previousIdleBehavior,
      random,
    )

    return state ? { type: 'idle-behavior', state } : { type: 'none' }
  }

  return { type: 'none' }
}
