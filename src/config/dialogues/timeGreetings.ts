import type { TimeGreetingConfig } from '../../types/timeGreeting'

export const timeGreetings: TimeGreetingConfig = {
  morning: [
    '早上好呀，今天也要元气满满～',
    '{{userNickname}}，早上好！新的一天开始啦。',
  ],
  noon: ['中午好，忙完记得好好吃饭呀。', '到午休时间啦，先让自己喘口气吧。'],
  afternoon: ['下午好，我来陪你继续加油。', '忙碌的下午，也别忘了喝口水呀。'],
  evening: ['晚上好，今天过得怎么样？', '忙了一天辛苦啦，我来陪你放松一下。'],
  lateNight: [
    '已经很晚啦，忙完这点就早点休息吧。',
    '{{userNickname}}，别熬得太晚，我会担心你的。',
  ],
}
