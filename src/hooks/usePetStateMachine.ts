import { useReducer } from 'react'
import {
  createPetMachineSnapshot,
  petStateReducer,
} from '../services/petStateMachine'
import type { PetState } from '../types/petState'

export function usePetStateMachine(initialState: PetState = 'waking') {
  const [snapshot, dispatch] = useReducer(
    petStateReducer,
    initialState,
    createPetMachineSnapshot,
  )

  return {
    petState: snapshot.state,
    interactionVariant: snapshot.interactionVariant,
    transitionRevision: snapshot.revision,
    sendPetEvent: dispatch,
  }
}
