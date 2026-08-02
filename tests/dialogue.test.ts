import assert from 'node:assert/strict'
import test from 'node:test'
import {
  renderDialogueTemplate,
  selectRandomDialogue,
} from '../src/services/dialogue'

test('dialogue selection avoids repeating the previous line', () => {
  assert.equal(
    selectRandomDialogue(['第一句', '第二句'], '第一句', () => 0),
    '第二句',
  )
  assert.equal(selectRandomDialogue([], null), null)
})

test('dialogue templates replace only supported variables', () => {
  assert.equal(
    renderDialogueTemplate('你好，{{userNickname}}，现在 {{currentTime}}。', {
      userNickname: '小王',
      currentTime: '09:30',
      today: '8月2日',
    }),
    '你好，小王，现在 09:30。',
  )
})
