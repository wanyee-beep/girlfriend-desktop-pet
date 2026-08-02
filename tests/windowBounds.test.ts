import assert from 'node:assert/strict'
import test from 'node:test'
import { ensureWindowPositionIsVisible } from '../electron/services/windowBounds'

const workArea = { x: 0, y: 0, width: 1440, height: 900 }
const petSize = { width: 240, height: 300 }

test('fully off-screen pet is clamped inside the current display', () => {
  assert.deepEqual(
    ensureWindowPositionIsVisible({ x: 2000, y: 1000 }, petSize, [workArea], 'full'),
    { x: 1200, y: 600 },
  )
})

test('minimum visibility retains a reachable edge of the pet', () => {
  assert.deepEqual(
    ensureWindowPositionIsVisible({ x: 2000, y: 1000 }, petSize, [workArea]),
    { x: 1392, y: 852 },
  )
})
