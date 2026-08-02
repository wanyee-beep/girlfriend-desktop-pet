import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  Tray,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from 'electron'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { IPC_CHANNELS } from './ipc/channels'
import {
  claimGreetingForDate,
  getDesktopPetSettings,
  getStoredWindowPosition,
  resetDesktopPetSettings,
  setStoredWindowPosition,
  updateDesktopPetSettings,
} from './services/settings'
import {
  ensureWindowPositionIsVisible,
  isPoint,
  type Point,
} from './services/windowBounds'
import {
  getLaunchAtLoginState,
  setLaunchAtLoginState,
} from './services/launchAtLogin'
import {
  claimDueReminders,
  createReminder,
  deleteReminder,
  getReminders,
  updateReminder,
} from './services/reminders'
import { logError, openLogDirectory } from './services/logger'
import type {
  DesktopPetScale,
  DesktopPetSettings,
  WindowPosition,
} from '../src/types/settings'
import type { Reminder } from '../src/types/reminder'

const currentDirectory = dirname(fileURLToPath(import.meta.url))
const appRoot = join(currentDirectory, '..')

let mainWindow: BrowserWindow | null = null
let settingsWindow: BrowserWindow | null = null
let tray: Tray | null = null
let activeDrag: { cursorStart: Point; windowStart: Point } | null = null
let reminderCheckTimer: ReturnType<typeof setInterval> | null = null
let desktopSettings = getDesktopPetSettings()
const isPrimaryInstance = app.requestSingleInstanceLock()

const PET_WINDOW_WIDTH = 240
const PET_WINDOW_HEIGHT = 300
const SCREEN_EDGE_GAP = 16

function getWorkAreas() {
  return screen.getAllDisplays().map(({ workArea }) => workArea)
}

function getWorkAreasForStoredPosition(position: WindowPosition | null) {
  if (position?.displayId === null || position?.displayId === undefined) {
    return getWorkAreas()
  }

  const display = screen
    .getAllDisplays()
    .find((candidate) => candidate.id === position.displayId)

  return display ? [display.workArea] : [screen.getPrimaryDisplay().workArea]
}

function getPetWindowSize(scale = desktopSettings.scale) {
  return {
    width: Math.round(PET_WINDOW_WIDTH * scale),
    height: Math.round(PET_WINDOW_HEIGHT * scale),
  }
}

function registerGreetingIpc(): void {
  ipcMain.handle(
    IPC_CHANNELS.greetingClaimForDate,
    (event, dateKey: unknown): boolean => {
      if (!isFromMainWindow(event)) {
        return false
      }

      return claimGreetingForDate(dateKey)
    },
  )
}

function broadcastReminders(reminders = getReminders()): void {
  for (const window of [mainWindow, settingsWindow]) {
    if (window && !window.isDestroyed()) {
      window.webContents.send(IPC_CHANNELS.remindersChanged, reminders)
    }
  }
}

function checkDueReminders(): void {
  const dueReminders = claimDueReminders(new Date())
  if (dueReminders.length === 0) {
    return
  }

  broadcastReminders()
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  dueReminders.forEach((reminder) => {
    mainWindow?.webContents.send(IPC_CHANNELS.reminderTriggered, reminder)
  })
}

function startReminderScheduler(): void {
  if (reminderCheckTimer) {
    return
  }

  checkDueReminders()
  reminderCheckTimer = setInterval(checkDueReminders, 15_000)
}

function registerReminderIpc(): void {
  ipcMain.handle(IPC_CHANNELS.remindersGet, (event): Reminder[] => {
    return isFromSettingsConsumer(event) ? getReminders() : []
  })
  ipcMain.handle(IPC_CHANNELS.remindersCreate, (event, draft: unknown) => {
    if (!isFromSettingsWindow(event)) {
      return null
    }

    const reminder = createReminder(draft)
    if (reminder) {
      broadcastReminders()
    }
    return reminder
  })
  ipcMain.handle(
    IPC_CHANNELS.remindersUpdate,
    (event, id: unknown, update: unknown) => {
      if (!isFromSettingsWindow(event)) {
        return null
      }

      const reminders = updateReminder(id, update)
      if (reminders) {
        broadcastReminders(reminders)
      }
      return reminders
    },
  )
  ipcMain.handle(IPC_CHANNELS.remindersDelete, (event, id: unknown) => {
    if (!isFromSettingsWindow(event)) {
      return null
    }

    const reminders = deleteReminder(id)
    if (reminders) {
      broadcastReminders(reminders)
    }
    return reminders
  })
}

function getDefaultWindowPosition(
  size = getPetWindowSize(),
): Point {
  const { workArea } = screen.getPrimaryDisplay()

  return {
    x: workArea.x + workArea.width - size.width - SCREEN_EDGE_GAP,
    y: workArea.y + workArea.height - size.height - SCREEN_EDGE_GAP,
  }
}

function moveWindowToCurrentDisplayBottomRight(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  const { workArea } = screen.getDisplayMatching(mainWindow.getBounds())
  const size = getPetWindowSize()
  const position = {
    x: workArea.x + workArea.width - size.width - SCREEN_EDGE_GAP,
    y: workArea.y + workArea.height - size.height - SCREEN_EDGE_GAP,
  }

  mainWindow.setPosition(position.x, position.y, false)
  saveCurrentWindowPosition()
}

function applyPetWindowScale(scale: DesktopPetScale): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  const currentBounds = mainWindow.getBounds()
  const nextSize = getPetWindowSize(scale)

  if (
    currentBounds.width === nextSize.width &&
    currentBounds.height === nextSize.height
  ) {
    return
  }

  const proposedPosition = {
    x: currentBounds.x + Math.round((currentBounds.width - nextSize.width) / 2),
    y: currentBounds.y + currentBounds.height - nextSize.height,
  }
  const nextPosition = ensureWindowPositionIsVisible(
    proposedPosition,
    nextSize,
    getWorkAreas(),
    'full',
  )

  mainWindow.setBounds({ ...nextPosition, ...nextSize }, false)
  saveCurrentWindowPosition()
}

function applyDesktopPetSettings(
  settings: DesktopPetSettings,
  notifyRenderer = true,
): void {
  desktopSettings = settings

  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setAlwaysOnTop(settings.alwaysOnTop)
    applyPetWindowScale(settings.scale)

    if (notifyRenderer) {
      mainWindow.webContents.send(IPC_CHANNELS.settingsChanged, settings)
    }
  }

  if (notifyRenderer && settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.webContents.send(IPC_CHANNELS.settingsChanged, settings)
  }

  updateTrayMenu()
}

function isPetWindowVisible(): boolean {
  return Boolean(mainWindow && !mainWindow.isDestroyed() && mainWindow.isVisible())
}

function showPetWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore()
  }
  mainWindow.show()
  mainWindow.focus()
  updateTrayMenu()
}

function hidePetWindow(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  mainWindow.hide()
  updateTrayMenu()
}

function updateTrayMenu(): void {
  if (!tray) {
    return
  }

  const petIsVisible = isPetWindowVisible()
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '显示桌宠',
        enabled: !petIsVisible,
        click: showPetWindow,
      },
      {
        label: '隐藏桌宠',
        enabled: petIsVisible,
        click: hidePetWindow,
      },
      { type: 'separator' },
      { label: '打开设置', click: openSettingsWindow },
      {
        label: desktopSettings.animationEnabled ? '暂停动画' : '继续动画',
        click: () => {
          applyDesktopPetSettings(
            updateDesktopPetSettings({
              animationEnabled: !desktopSettings.animationEnabled,
            }),
          )
        },
      },
      { type: 'separator' },
      { label: '退出应用', click: () => app.quit() },
    ]),
  )
}

function getTrayIconPath(): string {
  const relativePath = join('assets', 'character', 'placeholder', 'pet-placeholder.svg')
  return app.isPackaged
    ? join(process.resourcesPath, relativePath)
    : join(appRoot, relativePath)
}

function createTray(): void {
  if (tray) {
    return
  }

  const icon = nativeImage.createFromPath(getTrayIconPath())
  if (icon.isEmpty()) {
    return
  }

  tray = new Tray(icon.resize({ width: 18, height: 18 }))
  tray.setToolTip('女朋友桌宠')
  tray.on('click', showPetWindow)
  updateTrayMenu()
}

function monitorRenderer(window: BrowserWindow, name: string): void {
  window.webContents.on('render-process-gone', (_event, details) => {
    logError(`${name}-renderer-gone`, details.reason)
  })
  window.webContents.on(
    'did-fail-load',
    (_event, errorCode, errorDescription, _validatedUrl, isMainFrame) => {
      if (isMainFrame) {
        logError(`${name}-load-failed`, `${errorCode}: ${errorDescription}`)
      }
    },
  )
}

function synchronizeLaunchAtLoginSetting(): void {
  const actualState = getLaunchAtLoginState()

  if (desktopSettings.launchAtLogin !== actualState) {
    desktopSettings = updateDesktopPetSettings({
      launchAtLogin: actualState,
    })
  }
}

function getRequestedLaunchAtLogin(update: unknown): boolean | undefined {
  if (typeof update !== 'object' || update === null || Array.isArray(update)) {
    return undefined
  }

  const candidate = update as Record<string, unknown>
  return typeof candidate.launchAtLogin === 'boolean'
    ? candidate.launchAtLogin
    : undefined
}

function updateSettingsWithLaunchAtLogin(update: unknown): DesktopPetSettings {
  let nextSettings = updateDesktopPetSettings(update)
  const requestedLaunchAtLogin = getRequestedLaunchAtLogin(update)

  if (requestedLaunchAtLogin === undefined) {
    return nextSettings
  }

  const actualLaunchAtLogin = setLaunchAtLoginState(requestedLaunchAtLogin)
  if (nextSettings.launchAtLogin !== actualLaunchAtLogin) {
    nextSettings = updateDesktopPetSettings({
      launchAtLogin: actualLaunchAtLogin,
    })
  }

  return nextSettings
}

function resetSettingsWithLaunchAtLogin(): DesktopPetSettings {
  const actualLaunchAtLogin = setLaunchAtLoginState(false)
  let nextSettings = resetDesktopPetSettings()

  if (nextSettings.launchAtLogin !== actualLaunchAtLogin) {
    nextSettings = updateDesktopPetSettings({
      launchAtLogin: actualLaunchAtLogin,
    })
  }

  return nextSettings
}

function loadRendererView(window: BrowserWindow, view?: 'settings'): void {
  const developmentServerUrl = process.env.VITE_DEV_SERVER_URL

  if (developmentServerUrl) {
    const url = new URL(developmentServerUrl)
    if (view) {
      url.searchParams.set('view', view)
    }
    void window.loadURL(url.toString())
    return
  }

  if (view) {
    void window.loadFile(join(appRoot, 'dist', 'index.html'), {
      query: { view },
    })
    return
  }

  void window.loadFile(join(appRoot, 'dist', 'index.html'))
}

function openSettingsWindow(): void {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) {
      settingsWindow.restore()
    }
    settingsWindow.show()
    settingsWindow.focus()
    return
  }

  try {
    settingsWindow = new BrowserWindow({
    width: 440,
    height: 640,
    minWidth: 400,
    minHeight: 560,
    show: false,
    title: '桌宠设置',
    transparent: false,
    backgroundColor: '#fff8fb',
    resizable: true,
    fullscreenable: false,
    webPreferences: {
      preload: join(currentDirectory, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    })

    settingsWindow.once('ready-to-show', () => {
      settingsWindow?.show()
      settingsWindow?.focus()
    })
    settingsWindow.on('closed', () => {
      settingsWindow = null
    })

    monitorRenderer(settingsWindow, 'settings-window')
    loadRendererView(settingsWindow, 'settings')
  } catch (error) {
    settingsWindow = null
    logError('settings-window-create', error)
  }
}

function toggleOpenAtLogin(): void {
  const nextSettings = updateSettingsWithLaunchAtLogin({
    launchAtLogin: !getLaunchAtLoginState(),
  })
  applyDesktopPetSettings(nextSettings)
}

function showContextMenu(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  const openAtLogin = getLaunchAtLoginState()
  const menu = Menu.buildFromTemplate([
    {
      label: desktopSettings.animationEnabled ? '暂停动画' : '继续动画',
      click: () => {
        applyDesktopPetSettings(
          updateDesktopPetSettings({
            animationEnabled: !desktopSettings.animationEnabled,
          }),
        )
      },
    },
    {
      label: '显示台词气泡',
      type: 'checkbox',
      checked: desktopSettings.bubblesEnabled,
      click: (item) => {
        applyDesktopPetSettings(
          updateDesktopPetSettings({ bubblesEnabled: item.checked }),
        )
      },
    },
    { type: 'separator' },
    {
      label: '回到屏幕右下角',
      click: moveWindowToCurrentDisplayBottomRight,
    },
    {
      label: '打开设置',
      click: openSettingsWindow,
    },
    {
      label: '设置开机启动',
      type: 'checkbox',
      checked: openAtLogin,
      enabled: app.isPackaged,
      click: toggleOpenAtLogin,
    },
    { type: 'separator' },
    {
      label: '关于',
      click: () => {
        void dialog.showMessageBox(mainWindow!, {
          type: 'info',
          title: '关于女朋友桌宠',
          message: '女朋友桌宠',
          detail: `版本 ${app.getVersion()}\n所有角色素材均需获得本人授权。`,
          buttons: ['知道了'],
          defaultId: 0,
          noLink: true,
        })
      },
    },
    {
      label: '打开日志目录',
      click: () => void openLogDirectory(),
    },
    { type: 'separator' },
    { label: '退出应用', role: 'quit' },
  ])

  menu.popup({ window: mainWindow })
}

function registerContextMenuIpc(): void {
  ipcMain.on(IPC_CHANNELS.contextMenuOpen, (event) => {
    if (isFromMainWindow(event)) {
      showContextMenu()
    }
  })
  ipcMain.handle(IPC_CHANNELS.contextMenuGetState, (event) => {
    if (!isFromMainWindow(event)) {
      return { animationPaused: false, bubblesVisible: true }
    }

    return {
      animationPaused: !desktopSettings.animationEnabled,
      bubblesVisible: desktopSettings.bubblesEnabled,
    }
  })
}

function registerSettingsIpc(): void {
  ipcMain.handle(IPC_CHANNELS.settingsGet, (event) => {
    return isFromSettingsConsumer(event) ? desktopSettings : null
  })
  ipcMain.handle(IPC_CHANNELS.settingsUpdate, (event, update: unknown) => {
    if (!isFromSettingsConsumer(event)) {
      return null
    }

    const nextSettings = updateSettingsWithLaunchAtLogin(update)
    applyDesktopPetSettings(nextSettings)
    return nextSettings
  })
  ipcMain.handle(IPC_CHANNELS.settingsReset, (event) => {
    if (!isFromSettingsConsumer(event)) {
      return null
    }

    const nextSettings = resetSettingsWithLaunchAtLogin()
    applyDesktopPetSettings(nextSettings)
    return nextSettings
  })
  ipcMain.on(IPC_CHANNELS.settingsWindowClose, (event) => {
    if (isFromSettingsWindow(event)) {
      settingsWindow?.close()
    }
  })
}

function registerDiagnosticsIpc(): void {
  ipcMain.on(
    IPC_CHANNELS.diagnosticsRendererError,
    (event, context: unknown, message: unknown) => {
      if (
        !isFromSettingsConsumer(event) ||
        typeof context !== 'string' ||
        typeof message !== 'string'
      ) {
        return
      }

      logError(`renderer-${context.slice(0, 80)}`, message.slice(0, 500))
    },
  )
  ipcMain.on(IPC_CHANNELS.diagnosticsAssetLoadFailed, (event) => {
    if (isFromMainWindow(event)) {
      logError('character-asset-load-failed', 'Character asset could not be loaded')
    }
  })
}

function getInitialWindowPosition(): Point {
  const size = getPetWindowSize()
  const storedPosition = getStoredWindowPosition()

  return ensureWindowPositionIsVisible(
    storedPosition ?? getDefaultWindowPosition(size),
    size,
    getWorkAreasForStoredPosition(storedPosition),
    'full',
  )
}

function saveCurrentWindowPosition(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  const bounds = mainWindow.getBounds()
  const display = screen.getDisplayMatching(bounds)
  setStoredWindowPosition({
    x: bounds.x,
    y: bounds.y,
    displayId: display.id,
  })
}

function keepCurrentWindowVisible(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  const [x, y] = mainWindow.getPosition()
  const size = getPetWindowSize()
  const nextPosition = ensureWindowPositionIsVisible(
    { x, y },
    size,
    getWorkAreas(),
    'full',
  )

  if (nextPosition.x !== x || nextPosition.y !== y) {
    mainWindow.setPosition(nextPosition.x, nextPosition.y, false)
  }

  saveCurrentWindowPosition()
}

function moveWindowToPrimaryDisplayAfterRemoval(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    return
  }

  const storedPosition = getStoredWindowPosition()
  const storedDisplayStillExists = screen
    .getAllDisplays()
    .some((display) => display.id === storedPosition?.displayId)

  if (
    storedPosition &&
    storedPosition.displayId !== null &&
    !storedDisplayStillExists
  ) {
    const position = getDefaultWindowPosition(getPetWindowSize())
    mainWindow.setPosition(position.x, position.y, false)
    saveCurrentWindowPosition()
    return
  }

  keepCurrentWindowVisible()
}

function isFromMainWindow(
  event: IpcMainEvent | IpcMainInvokeEvent,
): boolean {
  return Boolean(mainWindow && event.sender === mainWindow.webContents)
}

function isFromSettingsWindow(
  event: IpcMainEvent | IpcMainInvokeEvent,
): boolean {
  return Boolean(settingsWindow && event.sender === settingsWindow.webContents)
}

function isFromSettingsConsumer(
  event: IpcMainEvent | IpcMainInvokeEvent,
): boolean {
  return isFromMainWindow(event) || isFromSettingsWindow(event)
}

function registerWindowDragIpc(): void {
  ipcMain.on(
    IPC_CHANNELS.windowDragStart,
    (event: IpcMainEvent, cursorPosition: unknown) => {
      if (!isFromMainWindow(event) || !isPoint(cursorPosition) || !mainWindow) {
        return
      }

      const [x, y] = mainWindow.getPosition()
      activeDrag = {
        cursorStart: cursorPosition,
        windowStart: { x, y },
      }
    },
  )

  ipcMain.on(
    IPC_CHANNELS.windowDragMove,
    (event: IpcMainEvent, cursorPosition: unknown) => {
      if (
        !isFromMainWindow(event) ||
        !isPoint(cursorPosition) ||
        !mainWindow ||
        !activeDrag
      ) {
        return
      }

      const nextPosition = ensureWindowPositionIsVisible(
        {
          x:
            activeDrag.windowStart.x +
            cursorPosition.x -
            activeDrag.cursorStart.x,
          y:
            activeDrag.windowStart.y +
            cursorPosition.y -
            activeDrag.cursorStart.y,
        },
        getPetWindowSize(),
        getWorkAreas(),
        'full',
      )

      mainWindow.setPosition(nextPosition.x, nextPosition.y, false)
    },
  )

  ipcMain.on(IPC_CHANNELS.windowDragEnd, (event: IpcMainEvent) => {
    if (!isFromMainWindow(event) || !activeDrag) {
      return
    }

    activeDrag = null
    saveCurrentWindowPosition()
  })
}

function createWindow(): void {
  try {
    const position = getInitialWindowPosition()
    const size = getPetWindowSize()

    mainWindow = new BrowserWindow({
    ...position,
    ...size,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: desktopSettings.alwaysOnTop,
    skipTaskbar: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    hasShadow: false,
    webPreferences: {
      preload: join(currentDirectory, 'preload.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,
    },
    })

    mainWindow.once('ready-to-show', () => {
      mainWindow?.show()
      updateTrayMenu()
    })

    mainWindow.on('closed', () => {
      activeDrag = null
      mainWindow = null
      updateTrayMenu()
    })

    mainWindow.on('close', saveCurrentWindowPosition)

    monitorRenderer(mainWindow, 'pet-window')
    loadRendererView(mainWindow)
  } catch (error) {
    mainWindow = null
    logError('pet-window-create', error)
  }
}

if (!isPrimaryInstance) {
  app.quit()
} else {
  process.on('uncaughtException', (error) => {
    logError('main-uncaught-exception', error)
  })
  process.on('unhandledRejection', (reason) => {
    logError('main-unhandled-rejection', reason)
  })

  app.on('second-instance', () => {
    showPetWindow()
  })

  app.whenReady().then(() => {
    app.dock?.hide()
    registerWindowDragIpc()
    registerGreetingIpc()
    registerContextMenuIpc()
    registerSettingsIpc()
    registerReminderIpc()
    registerDiagnosticsIpc()
    synchronizeLaunchAtLoginSetting()
    createWindow()
    createTray()
    startReminderScheduler()

    screen.on('display-added', keepCurrentWindowVisible)
    screen.on('display-removed', moveWindowToPrimaryDisplayAfterRemoval)
    screen.on('display-metrics-changed', keepCurrentWindowVisible)

    app.on('activate', () => {
      showPetWindow()
    })
  }).catch((error: unknown) => {
    logError('app-ready', error)
  })

  app.on('window-all-closed', () => {
    if (reminderCheckTimer) {
      clearInterval(reminderCheckTimer)
      reminderCheckTimer = null
    }
    app.quit()
  })
}
