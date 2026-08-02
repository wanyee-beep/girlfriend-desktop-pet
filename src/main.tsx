import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { SettingsApp } from './components/Settings/SettingsApp'
import './styles.css'

const isSettingsView =
  new URLSearchParams(window.location.search).get('view') === 'settings'

document.documentElement.dataset.view = isSettingsView ? 'settings' : 'pet'
document.title = isSettingsView ? '桌宠设置' : '女朋友桌宠'

window.addEventListener('error', (event) => {
  window.desktopPet.diagnostics.reportRendererError('window-error', event.message)
})

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason instanceof Error ? event.reason.message : String(event.reason)
  window.desktopPet.diagnostics.reportRendererError('unhandled-rejection', reason)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSettingsView ? <SettingsApp /> : <App />}
  </StrictMode>,
)
