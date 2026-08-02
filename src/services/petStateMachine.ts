import type {
  PetEvent,
  PetMachineSnapshot,
  PetState,
} from '../types/petState'

export const PET_STATE_PRIORITY: Readonly<Record<PetState, number>> = {
  idle: 0,
  dazing: 1,
  stretching: 1,
  looking: 1,
  encouraging: 1,
  sleepy: 2,
  clicked: 3,
  happy: 4,
  sleeping: 5,
  waking: 6,
  dragging: 7,
}

export const PET_STATE_TRANSITIONS: Readonly<
  Record<PetState, readonly PetState[]>
> = {
  idle: [
    'dazing',
    'stretching',
    'looking',
    'encouraging',
    'clicked',
    'happy',
    'sleepy',
    'sleeping',
    'waking',
    'dragging',
  ],
  dazing: ['idle', 'clicked', 'happy', 'dragging'],
  stretching: ['idle', 'clicked', 'happy', 'dragging'],
  looking: ['idle', 'clicked', 'happy', 'dragging'],
  encouraging: ['idle', 'clicked', 'happy', 'dragging'],
  clicked: ['idle', 'happy', 'dragging'],
  happy: ['idle', 'dragging'],
  sleepy: ['idle', 'clicked', 'happy', 'sleeping', 'dragging'],
  sleeping: ['waking', 'dragging'],
  dragging: ['idle'],
  waking: ['idle', 'dragging'],
}

const TRANSIENT_STATES: ReadonlySet<PetState> = new Set([
  'dazing',
  'stretching',
  'looking',
  'encouraging',
  'clicked',
  'happy',
  'waking',
])

export function createPetMachineSnapshot(
  initialState: PetState = 'waking',
): PetMachineSnapshot {
  return {
    state: initialState,
    revision: 0,
    interactionVariant: 0,
  }
}

export function canPetStateTransition(
  currentState: PetState,
  nextState: PetState,
): boolean {
  if (currentState === nextState) {
    return false
  }

  return PET_STATE_TRANSITIONS[currentState].includes(nextState)
}

function transitionTo(
  snapshot: PetMachineSnapshot,
  nextState: PetState,
  interactionVariant = snapshot.interactionVariant,
): PetMachineSnapshot {
  if (!canPetStateTransition(snapshot.state, nextState)) {
    return snapshot
  }

  return {
    state: nextState,
    revision: snapshot.revision + 1,
    interactionVariant,
  }
}

export function petStateReducer(
  snapshot: PetMachineSnapshot,
  event: PetEvent,
): PetMachineSnapshot {
  switch (event.type) {
    case 'CLICK':
      return transitionTo(
        snapshot,
        snapshot.state === 'sleeping' ? 'waking' : 'clicked',
        event.variant ?? 0,
      )
    case 'DOUBLE_CLICK':
      return transitionTo(
        snapshot,
        snapshot.state === 'sleeping' ? 'waking' : 'happy',
        event.variant ?? 0,
      )
    case 'REMINDER':
      return snapshot.state === 'sleeping'
        ? transitionTo(snapshot, 'waking')
        : transitionTo(snapshot, 'happy')
    case 'AUTO_BEHAVIOR':
      return transitionTo(snapshot, event.state)
    case 'BECOME_SLEEPY':
      return transitionTo(snapshot, 'sleepy')
    case 'FALL_ASLEEP':
      return transitionTo(snapshot, 'sleeping')
    case 'WAKE':
      return snapshot.state === 'sleeping'
        ? transitionTo(snapshot, 'waking')
        : snapshot
    case 'DRAG_START':
      return transitionTo(snapshot, 'dragging')
    case 'DRAG_END':
      return snapshot.state === 'dragging'
        ? transitionTo(snapshot, 'idle')
        : snapshot
    case 'ANIMATION_COMPLETE':
      return TRANSIENT_STATES.has(snapshot.state)
        ? transitionTo(snapshot, 'idle')
        : snapshot
    case 'REQUEST_STATE':
      return transitionTo(snapshot, event.state)
    case 'RESET':
      return snapshot.state === 'idle'
        ? snapshot
        : {
            state: 'idle',
            revision: snapshot.revision + 1,
            interactionVariant: 0,
          }
  }
}
