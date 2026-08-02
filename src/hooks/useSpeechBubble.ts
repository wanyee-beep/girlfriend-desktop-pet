import { useCallback, useEffect, useRef, useState } from 'react'
import { defaultDialogues } from '../config/dialogues/defaultDialogues'
import {
  createDialogueVariables,
  renderDialogueTemplate,
  selectRandomDialogue,
} from '../services/dialogue'
import type {
  DialogueCategory,
  DialogueVariables,
  VisibleDialogue,
} from '../types/dialogue'

const DEFAULT_VISIBLE_DURATION_MS = 3600

interface SpeechBubbleOptions {
  durationMs?: number
  enabled?: boolean
  random?: () => number
}

export function useSpeechBubble({
  durationMs = DEFAULT_VISIBLE_DURATION_MS,
  enabled = true,
  random = Math.random,
}: SpeechBubbleOptions = {}) {
  const [visibleDialogue, setVisibleDialogue] =
    useState<VisibleDialogue | null>(null)
  const hideTimerRef = useRef<number | null>(null)
  const previousDialogueRef = useRef<string | null>(null)
  const dialogueIdRef = useRef(0)

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current === null) {
      return
    }

    window.clearTimeout(hideTimerRef.current)
    hideTimerRef.current = null
  }, [])

  const hideDialogue = useCallback(() => {
    clearHideTimer()
    setVisibleDialogue(null)
  }, [clearHideTimer])

  useEffect(() => clearHideTimer, [clearHideTimer])

  const showText = useCallback(
    (category: DialogueCategory, text: string) => {
      if (!enabled) {
        return
      }

      clearHideTimer()
      dialogueIdRef.current += 1
      setVisibleDialogue({
        id: dialogueIdRef.current,
        category,
        text,
      })
      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null
        setVisibleDialogue(null)
      }, durationMs)
    },
    [clearHideTimer, durationMs, enabled],
  )

  const showDialogue = useCallback(
    (
      category: DialogueCategory,
      variables: DialogueVariables = createDialogueVariables(),
    ) => {
      const template = selectRandomDialogue(
        defaultDialogues[category],
        previousDialogueRef.current,
        random,
      )

      if (!template) {
        hideDialogue()
        return
      }

      clearHideTimer()
      previousDialogueRef.current = template
      showText(category, renderDialogueTemplate(template, variables))
    },
    [clearHideTimer, hideDialogue, random, showText],
  )

  return {
    hideDialogue,
    showDialogue,
    showText,
    visibleDialogue: enabled ? visibleDialogue : null,
  }
}
