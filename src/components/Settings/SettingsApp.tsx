import { useState, type FormEvent } from 'react'
import { useReminders } from '../../hooks/useReminders'
import { REMINDER_TYPES, type ReminderDraft, type ReminderType } from '../../types/reminder'
import { DESKTOP_PET_SCALE_OPTIONS } from '../../types/settings'
import { useDesktopSettings } from '../../hooks/useDesktopSettings'
import type { DesktopPetSettingsUpdate } from '../../types/settings'

export function SettingsApp() {
  const { resetSettings, settings, updateSettings } = useDesktopSettings()
  const { createReminder, deleteReminder, reminders, updateReminder } =
    useReminders()
  const [reminderDraft, setReminderDraft] = useState<ReminderDraft>({
    enabled: true,
    repeat: false,
    time: '09:00',
    title: '',
    type: 'water',
  })

  const update = (value: DesktopPetSettingsUpdate) => {
    void updateSettings(value)
  }

  const submitReminder = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void createReminder(reminderDraft).then((reminder) => {
      if (reminder) {
        setReminderDraft((current) => ({ ...current, title: '' }))
      }
    })
  }

  return (
    <main className="settings-page">
      <header className="settings-header">
        <p className="settings-eyebrow">女朋友桌宠</p>
        <h1>设置</h1>
        <p>修改后自动保存，并立即同步到桌宠。</p>
      </header>

      <section className="settings-section" aria-labelledby="identity-heading">
        <h2 id="identity-heading">称呼</h2>
        <label className="settings-field">
          <span>角色名称</span>
          <input
            maxLength={40}
            value={settings.characterName}
            onChange={(event) => update({ characterName: event.target.value })}
          />
        </label>
        <label className="settings-field">
          <span>怎么称呼你</span>
          <input
            maxLength={40}
            value={settings.userNickname}
            onChange={(event) => update({ userNickname: event.target.value })}
          />
        </label>
      </section>

      <section className="settings-section" aria-labelledby="display-heading">
        <h2 id="display-heading">显示与互动</h2>
        <label className="settings-field settings-field--inline">
          <span>桌宠大小</span>
          <select
            value={settings.scale}
            onChange={(event) =>
              update({ scale: Number(event.target.value) as typeof settings.scale })
            }
          >
            {DESKTOP_PET_SCALE_OPTIONS.map((scale) => (
              <option key={scale} value={scale}>
                {Math.round(scale * 100)}%
              </option>
            ))}
          </select>
        </label>
        <Toggle
          checked={settings.animationEnabled}
          label="播放动画"
          onChange={(checked) => update({ animationEnabled: checked })}
        />
        <Toggle
          checked={settings.soundEnabled}
          label="播放音效"
          onChange={(checked) => update({ soundEnabled: checked })}
        />
        <label className="settings-field settings-field--inline">
          <span>音效音量</span>
          <span className="settings-number">
            <input
              aria-label="音效音量"
              disabled={!settings.soundEnabled}
              max={100}
              min={0}
              step={5}
              type="range"
              value={Math.round(settings.soundVolume * 100)}
              onChange={(event) =>
                update({ soundVolume: Number(event.target.value) / 100 })
              }
            />
            {Math.round(settings.soundVolume * 100)}%
          </span>
        </label>
        <Toggle
          checked={settings.bubblesEnabled}
          label="显示台词气泡"
          onChange={(checked) => update({ bubblesEnabled: checked })}
        />
        <Toggle
          checked={settings.alwaysOnTop}
          label="始终置顶"
          onChange={(checked) => update({ alwaysOnTop: checked })}
        />
      </section>

      <section className="settings-section" aria-labelledby="behavior-heading">
        <h2 id="behavior-heading">自动行为</h2>
        <Toggle
          checked={settings.autoSleepEnabled}
          label="自动睡觉"
          onChange={(checked) => update({ autoSleepEnabled: checked })}
        />
        <label className="settings-field settings-field--inline">
          <span>无操作后睡觉</span>
          <span className="settings-number">
            <input
              aria-label="自动睡觉等待分钟数"
              disabled={!settings.autoSleepEnabled}
              max={1440}
              min={1}
              type="number"
              value={settings.autoSleepAfterMinutes}
              onChange={(event) =>
                update({ autoSleepAfterMinutes: Number(event.target.value) })
              }
            />
            分钟
          </span>
        </label>
        <Toggle
          checked={settings.launchAtLogin}
          label="开机启动"
          onChange={(checked) => update({ launchAtLogin: checked })}
        />
        <p className="settings-hint">
          开发模式不会注册；打包安装后会与系统登录启动状态同步。
        </p>
      </section>

      <section className="settings-section" aria-labelledby="reminder-heading">
        <h2 id="reminder-heading">温和提醒</h2>
        <form className="reminder-form" onSubmit={submitReminder}>
          <label className="settings-field settings-field--inline">
            <span>类型</span>
            <select
              value={reminderDraft.type}
              onChange={(event) =>
                setReminderDraft((current) => ({
                  ...current,
                  type: event.target.value as ReminderType,
                }))
              }
            >
              {REMINDER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {reminderTypeLabel(type)}
                </option>
              ))}
            </select>
          </label>
          <label className="settings-field settings-field--inline">
            <span>时间</span>
            <input
              aria-label="提醒时间"
              type="time"
              value={reminderDraft.time}
              onChange={(event) =>
                setReminderDraft((current) => ({
                  ...current,
                  time: event.target.value,
                }))
              }
            />
          </label>
          <label className="settings-field">
            <span>提醒内容</span>
            <input
              maxLength={60}
              placeholder="例如：记得喝水喔～"
              value={reminderDraft.title}
              onChange={(event) =>
                setReminderDraft((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
            />
          </label>
          <label className="settings-toggle">
            <span>每天重复</span>
            <input
              checked={reminderDraft.repeat}
              type="checkbox"
              onChange={(event) =>
                setReminderDraft((current) => ({
                  ...current,
                  repeat: event.target.checked,
                }))
              }
            />
          </label>
          <button className="button button--secondary reminder-form__submit" type="submit">
            添加提醒
          </button>
        </form>
        <div className="reminder-list" aria-live="polite">
          {reminders.length === 0 ? (
            <p className="settings-hint">还没有提醒，添加一个温和的小提示吧。</p>
          ) : (
            reminders.map((reminder) => (
              <article className="reminder-item" key={reminder.id}>
                <div>
                  <strong>{reminder.time}</strong>
                  <p>{reminder.title}</p>
                  <small>{reminder.repeat ? '每天重复' : '仅提醒一次'}</small>
                </div>
                <div className="reminder-item__actions">
                  <label className="settings-toggle" aria-label={`启用 ${reminder.title}`}>
                    <input
                      checked={reminder.enabled}
                      type="checkbox"
                      onChange={(event) =>
                        void updateReminder(reminder.id, {
                          enabled: event.target.checked,
                        })
                      }
                    />
                  </label>
                  <button
                    className="reminder-delete"
                    type="button"
                    onClick={() => void deleteReminder(reminder.id)}
                  >
                    删除
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      <footer className="settings-actions">
        <button className="button button--secondary" onClick={() => void resetSettings()}>
          恢复默认设置
        </button>
        <button className="button button--primary" onClick={window.desktopPet.settingsWindow.close}>
          关闭
        </button>
      </footer>
    </main>
  )
}

function reminderTypeLabel(type: ReminderType): string {
  return {
    water: '喝水',
    rest: '休息',
    meal: '吃饭',
    custom: '自定义',
  }[type]
}

interface ToggleProps {
  checked: boolean
  label: string
  onChange: (checked: boolean) => void
}

function Toggle({ checked, label, onChange }: ToggleProps) {
  return (
    <label className="settings-toggle">
      <span>{label}</span>
      <input
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
    </label>
  )
}
