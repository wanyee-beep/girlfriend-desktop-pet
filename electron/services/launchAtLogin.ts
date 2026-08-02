import { app } from 'electron'

export function getLaunchAtLoginState(): boolean {
  if (!app.isPackaged) {
    return false
  }

  return app.getLoginItemSettings().openAtLogin
}

export function setLaunchAtLoginState(enabled: boolean): boolean {
  if (!app.isPackaged) {
    return false
  }

  app.setLoginItemSettings({ openAtLogin: enabled, openAsHidden: false })
  return getLaunchAtLoginState()
}
