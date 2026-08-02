import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canPetStateTransition,
  createPetMachineSnapshot,
  petStateReducer,
} from '../src/services/petStateMachine'

test('sleeping pet wakes before handling a click', () => {
  const sleeping = createPetMachineSnapshot('sleeping')
  const waking = petStateReducer(sleeping, { type: 'CLICK', variant: 2 })

  assert.deepEqual(waking, {
    state: 'waking',
    revision: 1,
    interactionVariant: 2,
  })
  assert.equal(
    petStateReducer(waking, { type: 'ANIMATION_COMPLETE' }).state,
    'idle',
  )
})

test('dragging has priority and resets to idle when released', () => {
  const clicked = petStateReducer(createPetMachineSnapshot('idle'), {
    type: 'CLICK',
    variant: 1,
  })
  const dragging = petStateReducer(clicked, { type: 'DRAG_START' })

  assert.equal(dragging.state, 'dragging')
  assert.equal(petStateReducer(dragging, { type: 'DRAG_END' }).state, 'idle')
  assert.equal(canPetStateTransition('dragging', 'happy'), false)
})
