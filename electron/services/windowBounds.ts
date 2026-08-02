export interface Point {
  x: number
  y: number
}

export interface Rectangle extends Point {
  width: number
  height: number
}

export interface WindowSize {
  width: number
  height: number
}

export type VisibilityRequirement = 'minimum' | 'full'

const MINIMUM_VISIBLE_EDGE = 48

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum)
}

function getIntersectionSize(
  position: Point,
  size: WindowSize,
  workArea: Rectangle,
): WindowSize {
  const left = Math.max(position.x, workArea.x)
  const top = Math.max(position.y, workArea.y)
  const right = Math.min(position.x + size.width, workArea.x + workArea.width)
  const bottom = Math.min(position.y + size.height, workArea.y + workArea.height)

  return {
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  }
}

function distanceFromPointToRectangle(point: Point, rectangle: Rectangle): number {
  const nearestX = clamp(point.x, rectangle.x, rectangle.x + rectangle.width)
  const nearestY = clamp(point.y, rectangle.y, rectangle.y + rectangle.height)
  const deltaX = point.x - nearestX
  const deltaY = point.y - nearestY

  return deltaX * deltaX + deltaY * deltaY
}

export function ensureWindowPositionIsVisible(
  position: Point,
  size: WindowSize,
  workAreas: Rectangle[],
  visibility: VisibilityRequirement = 'minimum',
): Point {
  const roundedPosition = {
    x: Math.round(position.x),
    y: Math.round(position.y),
  }

  if (workAreas.length === 0) {
    return roundedPosition
  }

  const isAlreadyVisible = workAreas.some((workArea) => {
    const intersection = getIntersectionSize(roundedPosition, size, workArea)
    const requiredVisibleWidth = Math.min(
      visibility === 'full' ? size.width : MINIMUM_VISIBLE_EDGE,
      size.width,
      workArea.width,
    )
    const requiredVisibleHeight = Math.min(
      visibility === 'full' ? size.height : MINIMUM_VISIBLE_EDGE,
      size.height,
      workArea.height,
    )

    return (
      intersection.width >= requiredVisibleWidth &&
      intersection.height >= requiredVisibleHeight
    )
  })

  if (isAlreadyVisible) {
    return roundedPosition
  }

  const windowCenter = {
    x: roundedPosition.x + size.width / 2,
    y: roundedPosition.y + size.height / 2,
  }
  const nearestWorkArea = workAreas.reduce((nearest, candidate) => {
    const nearestDistance = distanceFromPointToRectangle(windowCenter, nearest)
    const candidateDistance = distanceFromPointToRectangle(windowCenter, candidate)

    return candidateDistance < nearestDistance ? candidate : nearest
  })
  const requiredVisibleWidth = Math.min(
    visibility === 'full' ? size.width : MINIMUM_VISIBLE_EDGE,
    size.width,
    nearestWorkArea.width,
  )
  const requiredVisibleHeight = Math.min(
    visibility === 'full' ? size.height : MINIMUM_VISIBLE_EDGE,
    size.height,
    nearestWorkArea.height,
  )

  return {
    x: Math.round(
      clamp(
        roundedPosition.x,
        nearestWorkArea.x - size.width + requiredVisibleWidth,
        nearestWorkArea.x + nearestWorkArea.width - requiredVisibleWidth,
      ),
    ),
    y: Math.round(
      clamp(
        roundedPosition.y,
        nearestWorkArea.y - size.height + requiredVisibleHeight,
        nearestWorkArea.y + nearestWorkArea.height - requiredVisibleHeight,
      ),
    ),
  }
}

export function isPoint(value: unknown): value is Point {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as Partial<Point>

  return Number.isFinite(candidate.x) && Number.isFinite(candidate.y)
}
