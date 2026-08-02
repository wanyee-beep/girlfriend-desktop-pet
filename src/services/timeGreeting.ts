import type {
  TimeGreetingConfig,
  TimeGreetingPeriod,
} from '../types/timeGreeting'

export function getTimeGreetingPeriod(date: Date): TimeGreetingPeriod {
  const hour = date.getHours()

  if (hour >= 5 && hour <= 10) return 'morning'
  if (hour >= 11 && hour <= 13) return 'noon'
  if (hour >= 14 && hour <= 17) return 'afternoon'
  if (hour >= 18 && hour <= 22) return 'evening'
  return 'lateNight'
}

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function getTimeGreetingCandidates(
  config: TimeGreetingConfig,
  date: Date,
): readonly string[] {
  return config[getTimeGreetingPeriod(date)]
}
