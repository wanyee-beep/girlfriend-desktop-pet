import type { DialogueVariables } from '../types/dialogue'

export function selectRandomDialogue(
  candidates: readonly string[],
  previousDialogue: string | null,
  random: () => number = Math.random,
): string | null {
  if (candidates.length === 0) {
    return null
  }

  const availableCandidates =
    candidates.length > 1
      ? candidates.filter((candidate) => candidate !== previousDialogue)
      : candidates
  const randomValue = Math.min(Math.max(random(), 0), 0.999999)

  return availableCandidates[
    Math.floor(randomValue * availableCandidates.length)
  ]
}

export function createDialogueVariables(
  date = new Date(),
  userNickname = '你',
): DialogueVariables {
  return {
    userNickname,
    currentTime: new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date),
    today: new Intl.DateTimeFormat('zh-CN', {
      month: 'long',
      day: 'numeric',
    }).format(date),
  }
}

export function renderDialogueTemplate(
  template: string,
  variables: DialogueVariables,
): string {
  return template.replace(
    /\{\{(userNickname|currentTime|today)\}\}/g,
    (_, key: keyof DialogueVariables) => variables[key],
  )
}
