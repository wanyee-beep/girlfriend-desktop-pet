import assert from 'node:assert/strict'
import test from 'node:test'
import {
  isReminderTime,
  normalizeReminderDraft,
} from '../src/services/reminderValidation'

test('reminder times accept only 24-hour HH:mm values', () => {
  assert.equal(isReminderTime('00:00'), true)
  assert.equal(isReminderTime('23:59'), true)
  assert.equal(isReminderTime('24:00'), false)
  assert.equal(isReminderTime('9:00'), false)
})

test('invalid reminder drafts are rejected and valid drafts are normalized', () => {
  assert.equal(normalizeReminderDraft({ time: 'invalid' }), null)
  assert.deepEqual(
    normalizeReminderDraft({ type: 'water', time: '08:30', title: '  ', repeat: true }),
    {
      enabled: true,
      repeat: true,
      time: '08:30',
      title: '该喝口水啦～',
      type: 'water',
    },
  )
})
