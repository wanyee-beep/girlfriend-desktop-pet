export const TIME_GREETING_PERIODS = [
  'morning',
  'noon',
  'afternoon',
  'evening',
  'lateNight',
] as const

export type TimeGreetingPeriod = (typeof TIME_GREETING_PERIODS)[number]

export type TimeGreetingConfig = Readonly<
  Record<TimeGreetingPeriod, readonly string[]>
>
