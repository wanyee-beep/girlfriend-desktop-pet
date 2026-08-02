import {
  IDLE_BEHAVIOR_STATES,
  type IdleBehaviorState,
} from '../types/petState'

export interface AutoBehaviorConfig {
  checkIntervalMs: number
  initialIdleDelayMs: number
  idleBehaviorIntervalMinMs: number
  idleBehaviorIntervalMaxMs: number
  sleepyAfterMs: number
  sleepAfterMs: number
  idleBehaviors: readonly IdleBehaviorState[]
}

export const autoBehaviorConfig: AutoBehaviorConfig = {
  checkIntervalMs: 1000,
  initialIdleDelayMs: 30_000,
  idleBehaviorIntervalMinMs: 35_000,
  idleBehaviorIntervalMaxMs: 70_000,
  sleepyAfterMs: 5 * 60_000,
  sleepAfterMs: 10 * 60_000,
  idleBehaviors: IDLE_BEHAVIOR_STATES,
}
