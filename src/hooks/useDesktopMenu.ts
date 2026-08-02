import {
  useCallback,
  type MouseEvent as ReactMouseEvent,
} from 'react'

export function useDesktopMenu() {
  const onContextMenu = useCallback((event: ReactMouseEvent<HTMLElement>) => {
    event.preventDefault()
    window.desktopPet.contextMenu.open()
  }, [])

  return {
    contextMenuHandlers: { onContextMenu },
  }
}
