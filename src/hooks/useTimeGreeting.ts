import { useEffect } from 'react'
import { timeGreetings } from '../config/dialogues/timeGreetings'
import {
  createDialogueVariables,
  renderDialogueTemplate,
  selectRandomDialogue,
} from '../services/dialogue'
import {
  getLocalDateKey,
  getTimeGreetingCandidates,
} from '../services/timeGreeting'

interface DailyGreetingClaim {
  dateKey: string
  promise: Promise<boolean>
}

let dailyGreetingClaim: DailyGreetingClaim | null = null
let deliveredGreetingDate: string | null = null

function claimDailyGreeting(dateKey: string): Promise<boolean> {
  if (dailyGreetingClaim?.dateKey === dateKey) {
    return dailyGreetingClaim.promise
  }

  dailyGreetingClaim = {
    dateKey,
    promise: window.desktopPet.dailyGreeting.claimForDate(dateKey),
  }
  return dailyGreetingClaim.promise
}

interface TimeGreetingOptions {
  onGreeting: (text: string) => void
  random?: () => number
  userNickname?: string
}

export function useTimeGreeting({
  onGreeting,
  random = Math.random,
  userNickname = '你',
}: TimeGreetingOptions) {
  useEffect(() => {
    let active = true
    const now = new Date()
    const dateKey = getLocalDateKey(now)

    void claimDailyGreeting(dateKey)
      .then((claimed) => {
        if (!active || !claimed || deliveredGreetingDate === dateKey) {
          return
        }

        const template = selectRandomDialogue(
          getTimeGreetingCandidates(timeGreetings, now),
          null,
          random,
        )

        if (template) {
          deliveredGreetingDate = dateKey
          onGreeting(
            renderDialogueTemplate(
              template,
              createDialogueVariables(now, userNickname),
            ),
          )
        }
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [onGreeting, random, userNickname])
}
