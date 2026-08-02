import type { DialogueCategory } from './dialogue'

export type PetInteractionKind = 'single' | 'double'

export type InteractionDialogueCategory = Extract<
  DialogueCategory,
  'clicked' | 'happy'
>

export interface PetInteraction {
  kind: PetInteractionKind
  animationVariant: number
  dialogueCategory: InteractionDialogueCategory
  occurredAt: number
}
