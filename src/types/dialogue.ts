export const DIALOGUE_CATEGORIES = [
  'greeting',
  'idle',
  'clicked',
  'happy',
  'sleepy',
  'wakeup',
  'encouragement',
  'meal',
  'work',
  'goodnight',
] as const

export type DialogueCategory = (typeof DIALOGUE_CATEGORIES)[number]

export type DialogueConfig = Readonly<
  Record<DialogueCategory, readonly string[]>
>

export interface DialogueVariables {
  userNickname: string
  currentTime: string
  today: string
}

export interface VisibleDialogue {
  id: number
  category: DialogueCategory
  text: string
}
