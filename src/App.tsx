import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { CharacterSprite } from './components/Pet/CharacterSprite'
import { SpeechBubble } from './components/SpeechBubble/SpeechBubble'
import { autoBehaviorConfig } from './config/autoBehavior'
import { defaultCharacter } from './config/characters/defaultCharacter'
import { useAutoBehavior } from './hooks/useAutoBehavior'
import { useDesktopMenu } from './hooks/useDesktopMenu'
import { useDesktopSettings } from './hooks/useDesktopSettings'
import { usePetInteraction } from './hooks/usePetInteraction'
import { usePetStateMachine } from './hooks/usePetStateMachine'
import { useSpeechBubble } from './hooks/useSpeechBubble'
import { useSoundEffects } from './hooks/useSoundEffects'
import { useTimeGreeting } from './hooks/useTimeGreeting'
import { useWindowDrag } from './hooks/useWindowDrag'
import { resolveStateAnimationName } from './services/characterAssets'
import { createDialogueVariables } from './services/dialogue'
import type { DialogueCategory } from './types/dialogue'
import type { PetInteraction } from './types/petInteraction'
import type { IdleBehaviorState } from './types/petState'
import type { Reminder } from './types/reminder'

function App() {
  const { contextMenuHandlers } = useDesktopMenu()
  const { settings } = useDesktopSettings()
  const animationPaused = !settings.animationEnabled
  const bubblesVisible = settings.bubblesEnabled
  const { playSoundEffect } = useSoundEffects({
    enabled: settings.soundEnabled,
    volume: settings.soundVolume,
  })
  const {
    interactionVariant,
    petState,
    sendPetEvent,
    transitionRevision,
  } =
    usePetStateMachine('waking')
  const previousPetStateRef = useRef(petState)
  const { hideDialogue, showDialogue, showText, visibleDialogue } =
    useSpeechBubble({ enabled: bubblesVisible })
  const handleTimeGreeting = useCallback(
    (text: string) => showText('greeting', text),
    [showText],
  )
  const handleReminder = useCallback(
    (reminder: Reminder) => {
      sendPetEvent({ type: 'REMINDER' })
      showText('work', reminder.title)
      playSoundEffect('happy')
    },
    [playSoundEffect, sendPetEvent, showText],
  )
  useEffect(() => window.desktopPet.reminders.onTriggered(handleReminder), [handleReminder])
  useTimeGreeting({
    onGreeting: handleTimeGreeting,
    userNickname: settings.userNickname,
  })
  useEffect(() => {
    const previousState = previousPetStateRef.current

    if (previousState === 'sleeping' && petState === 'waking') {
      playSoundEffect('wake')
    } else if (previousState !== 'sleeping' && petState === 'sleeping') {
      playSoundEffect('sleep')
    }

    previousPetStateRef.current = petState
  }, [petState, playSoundEffect])
  const showPersonalizedDialogue = useCallback(
    (category: DialogueCategory) => {
      showDialogue(
        category,
        createDialogueVariables(new Date(), settings.userNickname),
      )
    },
    [settings.userNickname, showDialogue],
  )
  const handleIdleBehavior = useCallback(
    (state: IdleBehaviorState) => {
      if (state === 'encouraging') {
        showPersonalizedDialogue('encouragement')
      }
    },
    [showPersonalizedDialogue],
  )
  const runtimeAutoBehaviorConfig = useMemo(() => {
    const sleepAfterMs = settings.autoSleepAfterMinutes * 60_000

    return {
      ...autoBehaviorConfig,
      sleepyAfterMs: Math.max(30_000, Math.floor(sleepAfterMs / 2)),
      sleepAfterMs,
    }
  }, [settings.autoSleepAfterMinutes])
  const {
    beginUserInteraction,
    endUserInteraction,
    recordUserInteraction,
  } = useAutoBehavior({
    enabled: settings.autoSleepEnabled,
    petState,
    sendPetEvent,
    onIdleBehavior: handleIdleBehavior,
    config: runtimeAutoBehaviorConfig,
  })
  const handleInteraction = useCallback(
    (interaction: PetInteraction) => {
      recordUserInteraction()
      playSoundEffect(interaction.kind === 'double' ? 'happy' : 'click')
      sendPetEvent({
        type: interaction.kind === 'single' ? 'CLICK' : 'DOUBLE_CLICK',
        variant: interaction.animationVariant,
      })
      showPersonalizedDialogue(interaction.dialogueCategory)
    },
    [
      playSoundEffect,
      recordUserInteraction,
      sendPetEvent,
      showPersonalizedDialogue,
    ],
  )
  const { interactionHandlers } = usePetInteraction({
    clickVariantCount: 2,
    onInteraction: handleInteraction,
  })
  const handleDragStart = useCallback(() => {
    beginUserInteraction()
    sendPetEvent({ type: 'DRAG_START' })
  }, [beginUserInteraction, sendPetEvent])
  const handleDragEnd = useCallback(() => {
    sendPetEvent({ type: 'DRAG_END' })
    endUserInteraction()
  }, [endUserInteraction, sendPetEvent])
  const { dragHandlers } = useWindowDrag({
    onDragStart: handleDragStart,
    onDragEnd: handleDragEnd,
  })
  const animationName = resolveStateAnimationName(
    defaultCharacter,
    petState,
    interactionVariant,
  )

  return (
    <main
      className="pet-stage"
      aria-label={settings.characterName}
      data-pet-state={petState}
      data-interaction-variant={interactionVariant}
      data-transition-revision={transitionRevision}
      data-animation-paused={animationPaused}
      data-bubbles-visible={bubblesVisible}
      data-settings-version={settings.settingsVersion}
      style={{ '--pet-scale': String(settings.scale) } as CSSProperties}
      {...contextMenuHandlers}
    >
      {visibleDialogue && (
        <SpeechBubble
          key={visibleDialogue.id}
          text={visibleDialogue.text}
          category={visibleDialogue.category}
          onClose={hideDialogue}
        />
      )}
      <CharacterSprite
        character={defaultCharacter}
        animationName={animationName}
        paused={animationPaused}
        className={`pet-character${petState === 'dragging' ? ' is-dragging' : ''}`}
        alt={settings.characterName}
        onAnimationComplete={() => {
          sendPetEvent({ type: 'ANIMATION_COMPLETE' })
        }}
        {...interactionHandlers}
        {...dragHandlers}
      />
    </main>
  )
}

export default App
