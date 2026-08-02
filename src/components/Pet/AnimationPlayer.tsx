import {
  useEffect,
  useRef,
  useState,
  type ImgHTMLAttributes,
  type SyntheticEvent,
} from 'react'
import { resolveFrameSource } from '../../services/characterAssets'

interface AnimationPlayerProps
  extends Omit<
    ImgHTMLAttributes<HTMLImageElement>,
    'src' | 'onError' | 'onLoad'
  > {
  animationId: string
  frames: readonly string[]
  frameDurationMs: number
  loop: boolean
  fallbackFrame: string
  paused?: boolean
  onComplete?: () => void
}

interface PreparedPlayback {
  animationId: string
  frames: readonly string[]
  frameDurationMs: number
  loop: boolean
}

const imageAvailabilityCache = new Map<string, Promise<boolean>>()

function checkImage(source: string): Promise<boolean> {
  const cachedAvailability = imageAvailabilityCache.get(source)
  if (cachedAvailability) {
    return cachedAvailability
  }

  const availability = new Promise<boolean>((resolve) => {
    const image = new Image()

    image.onload = () => {
      image.onload = null
      image.onerror = null
      resolve(true)
    }
    image.onerror = () => {
      image.onload = null
      image.onerror = null
      resolve(false)
    }
    image.src = source
  })

  imageAvailabilityCache.set(source, availability)
  return availability
}

async function prepareFrames(
  frames: readonly string[],
  fallbackFrame: string,
): Promise<readonly string[]> {
  const sources = frames.length > 0 ? frames : [fallbackFrame]
  const availabilityBySource = new Map(
    await Promise.all(
      [...new Set(sources)].map(async (source) => [source, await checkImage(source)] as const),
    ),
  )

  return sources.map((source) =>
    availabilityBySource.get(source) ? source : fallbackFrame,
  )
}

export function AnimationPlayer({
  animationId,
  frames,
  frameDurationMs,
  loop,
  fallbackFrame,
  paused = false,
  onComplete,
  style,
  ...imageProps
}: AnimationPlayerProps) {
  const [playback, setPlayback] = useState<PreparedPlayback>(() => ({
    animationId: 'fallback',
    frames: [fallbackFrame],
    frameDurationMs: 1000,
    loop: true,
  }))
  const [frameIndex, setFrameIndex] = useState(0)
  const [failedSources, setFailedSources] = useState<ReadonlySet<string>>(
    () => new Set(),
  )
  const [fallbackUnavailable, setFallbackUnavailable] = useState(false)
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    let cancelled = false

    void prepareFrames(frames, fallbackFrame).then((preparedFrames) => {
      if (cancelled) {
        return
      }

      completedRef.current = false
      setFrameIndex(0)
      setFallbackUnavailable(false)
      setPlayback({
        animationId,
        frames: preparedFrames,
        frameDurationMs,
        loop,
      })
    })

    return () => {
      cancelled = true
    }
  }, [animationId, fallbackFrame, frameDurationMs, frames, loop])

  useEffect(() => {
    if (paused || playback.animationId !== animationId) {
      return undefined
    }

    const isLastFrame = frameIndex >= playback.frames.length - 1

    if (!playback.loop && isLastFrame && completedRef.current) {
      return undefined
    }

    const timeout = window.setTimeout(() => {
      if (!isLastFrame) {
        setFrameIndex((current) => current + 1)
        return
      }

      if (playback.loop) {
        setFrameIndex(0)
        return
      }

      if (!completedRef.current) {
        completedRef.current = true
        onCompleteRef.current?.()
      }
    }, playback.frameDurationMs)

    return () => {
      window.clearTimeout(timeout)
    }
  }, [animationId, frameIndex, paused, playback])

  const configuredFrame = playback.frames[frameIndex] ?? fallbackFrame
  const frameSource = resolveFrameSource(
    configuredFrame,
    failedSources,
    fallbackFrame,
  )

  const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
    window.desktopPet.diagnostics.reportAssetLoadFailure()

    if (frameSource === fallbackFrame) {
      setFallbackUnavailable(true)
      return
    }

    setFailedSources((current) => new Set(current).add(configuredFrame))
    event.currentTarget.src = fallbackFrame
  }

  return (
    <img
      {...imageProps}
      src={frameSource}
      draggable={false}
      data-animation={playback.animationId}
      data-frame-index={frameIndex}
      data-animation-paused={paused}
      onError={handleError}
      onLoad={() => setFallbackUnavailable(false)}
      style={{
        ...style,
        visibility: fallbackUnavailable ? 'hidden' : style?.visibility,
      }}
    />
  )
}
