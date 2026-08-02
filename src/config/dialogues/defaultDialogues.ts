import type { DialogueConfig } from '../../types/dialogue'

export const defaultDialogues: DialogueConfig = {
  greeting: ['你来啦，今天也想陪着你。', '见到你真好～'],
  idle: ['我就在这里，安安静静陪你。', '偶尔休息一下也没关系呀。'],
  clicked: [
    '{{userNickname}}，我在呢～',
    '轻轻点我，是想我了吗？',
    '收到一份摸摸，心情变好啦。',
  ],
  happy: ['好开心呀，再靠近一点点！', '今天的快乐加倍啦～', '最喜欢和你贴贴啦。'],
  sleepy: ['有一点点困了……', '让我眯一小会儿吧。'],
  wakeup: ['醒来第一眼就看到你啦。', '早呀，我已经精神满满了！'],
  encouragement: ['慢慢来，你已经做得很好了。', '别着急，我会一直陪着你。'],
  meal: ['到饭点啦，要记得好好吃饭。', '吃饱一点，才有力气继续呀。'],
  work: ['专心忙吧，我在旁边陪你。', '辛苦啦，记得活动一下肩膀。'],
  goodnight: ['晚安，做一个甜甜的梦。', '今天辛苦了，早点休息吧。'],
}
