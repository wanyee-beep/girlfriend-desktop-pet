import { useCallback, useEffect, useRef } from 'react'
import { SOUND_EFFECTS } from '../config/soundEffects'
import type { SoundEffectId } from '../types/sound'

const PLAYBACK_COOLDOWN_MS = 180

interface ActiveTone {
  gain: GainNode
  oscillators: OscillatorNode[]
}

interface UseSoundEffectsOptions {
  enabled: boolean
  volume: number
}

export function useSoundEffects({ enabled, volume }: UseSoundEffectsOptions) {
  const audioContextRef = useRef<AudioContext | null>(null)
  const activeToneRef = useRef<ActiveTone | null>(null)
  const cleanupTimerRef = useRef<number | null>(null)
  const lastPlayedAtRef = useRef(0)

  const clearToneCleanupTimer = useCallback(() => {
    if (cleanupTimerRef.current !== null) {
      window.clearTimeout(cleanupTimerRef.current)
      cleanupTimerRef.current = null
    }
  }, [])

  const stopActiveTone = useCallback(() => {
    clearToneCleanupTimer()
    const activeTone = activeToneRef.current
    if (!activeTone) {
      return
    }

    activeTone.oscillators.forEach((oscillator) => oscillator.stop())
    activeTone.gain.disconnect()
    activeToneRef.current = null
  }, [clearToneCleanupTimer])

  useEffect(() => {
    return () => {
      stopActiveTone()
      void audioContextRef.current?.close()
      audioContextRef.current = null
    }
  }, [stopActiveTone])

  useEffect(() => {
    if (!enabled || volume <= 0) {
      stopActiveTone()
    }
  }, [enabled, stopActiveTone, volume])

  const playSoundEffect = useCallback(
    (effectId: SoundEffectId) => {
      if (!enabled || volume <= 0) {
        return
      }

      const now = Date.now()
      if (now - lastPlayedAtRef.current < PLAYBACK_COOLDOWN_MS) {
        return
      }
      lastPlayedAtRef.current = now

      const AudioContextConstructor = window.AudioContext
      if (!AudioContextConstructor) {
        return
      }

      const context = audioContextRef.current ?? new AudioContextConstructor()
      audioContextRef.current = context
      const config = SOUND_EFFECTS[effectId]

      const startTone = () => {
        stopActiveTone()

        const gain = context.createGain()
        const startedAt = context.currentTime
        const durationSeconds = config.durationMs / 1000
        const effectVolume = volume * config.volumeMultiplier

        gain.gain.setValueAtTime(0.0001, startedAt)
        gain.gain.exponentialRampToValueAtTime(effectVolume, startedAt + 0.01)
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          startedAt + durationSeconds,
        )
        gain.connect(context.destination)

        const oscillators = config.frequencies.map((frequency) => {
          const oscillator = context.createOscillator()
          oscillator.type = 'sine'
          oscillator.frequency.setValueAtTime(frequency, startedAt)
          oscillator.connect(gain)
          oscillator.start(startedAt)
          oscillator.stop(startedAt + durationSeconds)
          return oscillator
        })

        activeToneRef.current = { gain, oscillators }
        cleanupTimerRef.current = window.setTimeout(() => {
          if (activeToneRef.current?.gain === gain) {
            gain.disconnect()
            activeToneRef.current = null
          }
          cleanupTimerRef.current = null
        }, config.durationMs + 40)
      }

      if (context.state === 'suspended') {
        void context.resume().then(startTone).catch(() => undefined)
        return
      }

      startTone()
    },
    [enabled, stopActiveTone, volume],
  )

  return { playSoundEffect }
}
