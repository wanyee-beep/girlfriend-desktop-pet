import { app, shell } from 'electron'
import { appendFileSync, existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'

const MAX_LOG_BYTES = 512 * 1024
const MAX_LOG_BACKUPS = 3
const LOG_FILE_NAME = 'desktop-pet.log'

function getLogDirectory(): string {
  return app.getPath('logs')
}

function ensureLogDirectory(): string {
  const directory = getLogDirectory()
  if (!existsSync(directory)) {
    mkdirSync(directory, { recursive: true })
  }
  return directory
}

function getLogPath(): string {
  return join(ensureLogDirectory(), LOG_FILE_NAME)
}

function rotateLogs(logPath: string): void {
  if (!existsSync(logPath) || statSync(logPath).size < MAX_LOG_BYTES) {
    return
  }

  const oldestBackup = `${logPath}.${MAX_LOG_BACKUPS}`
  if (existsSync(oldestBackup)) {
    rmSync(oldestBackup)
  }

  for (let index = MAX_LOG_BACKUPS - 1; index >= 1; index -= 1) {
    const currentBackup = `${logPath}.${index}`
    if (existsSync(currentBackup)) {
      renameSync(currentBackup, `${logPath}.${index + 1}`)
    }
  }

  renameSync(logPath, `${logPath}.1`)
}

function summarizeError(error: unknown): string {
  const rawMessage = error instanceof Error
    ? `${error.name}: ${error.message}`
    : typeof error === 'string'
      ? error
      : 'Unknown error'

  return rawMessage.replace(/[\r\n]+/g, ' ').slice(0, 500)
}

/** Writes only a concise technical error summary; callers must not pass user data. */
export function logError(context: string, error: unknown): void {
  try {
    const logPath = getLogPath()
    rotateLogs(logPath)
    const safeContext = context.replace(/[^a-z0-9:._-]/gi, '-').slice(0, 80)
    const entry = `${new Date().toISOString()} [${safeContext}] ${summarizeError(error)}\n`
    appendFileSync(logPath, entry, 'utf8')
  } catch {
    // Logging must never create a second application failure.
  }
}

export async function openLogDirectory(): Promise<void> {
  try {
    const result = await shell.openPath(ensureLogDirectory())
    if (result) {
      logError('open-log-directory', result)
    }
  } catch (error) {
    logError('open-log-directory', error)
  }
}
