export const PET_STATES = [
  'idle',
  'dazing',
  'stretching',
  'looking',
  'encouraging',
  'clicked',
  'happy',
  'sleepy',
  'sleeping',
  'dragging',
  'waking',
] as const

export type PetState = (typeof PET_STATES)[number]

export const IDLE_BEHAVIOR_STATES = [
  'dazing',
  'stretching',
  'looking',
  'encouraging',
] as const satisfies readonly PetState[]

export type IdleBehaviorState = (typeof IDLE_BEHAVIOR_STATES)[number]

export interface PetMachineSnapshot {
  state: PetState
  revision: number
  interactionVariant: number
}

export type PetEvent =
  | { type: 'CLICK'; variant?: number }
  | { type: 'DOUBLE_CLICK'; variant?: number }
  | { type: 'REMINDER' }
  | { type: 'AUTO_BEHAVIOR'; state: IdleBehaviorState }
  | { type: 'BECOME_SLEEPY' }
  | { type: 'FALL_ASLEEP' }
  | { type: 'WAKE' }
  | { type: 'DRAG_START' }
  | { type: 'DRAG_END' }
  | { type: 'ANIMATION_COMPLETE' }
  | { type: 'REQUEST_STATE'; state: PetState }
  | { type: 'RESET' }
