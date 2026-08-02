import {
  useCallback,
  useEffect,
  useRef,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

interface ScreenPoint {
  x: number
  y: number
}

interface DragSession {
  pointerId: number
  start: ScreenPoint
  dragging: boolean
}

const DRAG_THRESHOLD = 5

interface WindowDragOptions {
  onDragStart?: () => void
  onDragEnd?: () => void
}

export function useWindowDrag(options: WindowDragOptions = {}) {
  const { onDragEnd, onDragStart } = options
  const sessionRef = useRef<DragSession | null>(null)
  const pendingMoveRef = useRef<ScreenPoint | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const suppressNextClickRef = useRef(false)

  const flushPendingMove = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    if (pendingMoveRef.current) {
      window.desktopPet.windowDrag.move(pendingMoveRef.current)
      pendingMoveRef.current = null
    }
  }, [])

  const scheduleMove = useCallback((position: ScreenPoint) => {
    pendingMoveRef.current = position

    if (animationFrameRef.current !== null) {
      return
    }

    animationFrameRef.current = requestAnimationFrame(() => {
      animationFrameRef.current = null

      if (pendingMoveRef.current) {
        window.desktopPet.windowDrag.move(pendingMoveRef.current)
        pendingMoveRef.current = null
      }
    })
  }, [])

  const finishDrag = useCallback(() => {
    const session = sessionRef.current

    if (session?.dragging) {
      flushPendingMove()
      window.desktopPet.windowDrag.end()
      suppressNextClickRef.current = true
      onDragEnd?.()
    }

    sessionRef.current = null
  }, [flushPendingMove, onDragEnd])

  useEffect(() => {
    return () => {
      if (sessionRef.current?.dragging) {
        flushPendingMove()
        window.desktopPet.windowDrag.end()
      }
    }
  }, [flushPendingMove])

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!event.isPrimary || event.button !== 0) {
      return
    }

    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    sessionRef.current = {
      pointerId: event.pointerId,
      start: { x: event.screenX, y: event.screenY },
      dragging: false,
    }
  }, [])

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const session = sessionRef.current

      if (!session || session.pointerId !== event.pointerId) {
        return
      }

      const currentPosition = { x: event.screenX, y: event.screenY }

      if (!session.dragging) {
        const distance = Math.hypot(
          currentPosition.x - session.start.x,
          currentPosition.y - session.start.y,
        )

        if (distance < DRAG_THRESHOLD) {
          return
        }

        session.dragging = true
        window.desktopPet.windowDrag.start(session.start)
        onDragStart?.()
      }

      scheduleMove(currentPosition)
    },
    [onDragStart, scheduleMove],
  )

  const onPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (sessionRef.current?.pointerId !== event.pointerId) {
        return
      }

      if (sessionRef.current.dragging) {
        scheduleMove({ x: event.screenX, y: event.screenY })
      }

      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId)
      }

      finishDrag()
    },
    [finishDrag, scheduleMove],
  )

  const onPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (sessionRef.current?.pointerId === event.pointerId) {
        finishDrag()
      }
    },
    [finishDrag],
  )

  const onLostPointerCapture = useCallback(() => {
    finishDrag()
  }, [finishDrag])

  const onClickCapture = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    if (!suppressNextClickRef.current) {
      return
    }

    suppressNextClickRef.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  return {
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture,
      onClickCapture,
    },
  }
}
