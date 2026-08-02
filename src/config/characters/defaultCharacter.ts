import fallbackFrame from '../../../assets/character/placeholder/pet-placeholder.svg'
import type { CharacterConfig } from '../../types/character'

/**
 * 角色素材加载(v2 正式素材 + 占位回退)。
 *
 * 正式素材为 v2 版本(spriteVersionNumber: 2):Q 版角色 8×11 透明图集拆出的
 * 73 帧,预期位于 `assets/character/v2/<行状态>/NN.png`,全部带 Alpha 透明通道。
 * 该目录默认不入库(真人形象授权范围待定),因此通过 `import.meta.glob` 发现帧:
 * - 本地存在 v2 帧时:启用完整 12 组动画(见下方状态映射)。
 * - 全新克隆没有 v2 帧时:所有动画回退为占位 SVG,项目仍可独立编译运行。
 * 放入自己的透明序列帧(相同目录结构)即可启用完整角色,无需改动本文件。
 *
 * 桌宠状态→动作行映射(部分状态没有专用动作行,采用语义最近的行):
 * - startup/waking:低头(180°)→ 平视(270°)→ 抬头(000°),抬头序列=苏醒
 * - dazing 发呆 ← waiting 行(出神期待)
 * - stretching 伸懒腰 ← jumping 行精选帧(起身-伸展-回落)
 * - looking 看向 ← 16 方向帧扫视序列(左→上→右)
 * - encouraging 提醒 ← waving 行(招手吸引注意)
 * - clicked 单击 ← running 行(积极响应手势)
 * - clicked-alt ← jumping 行(欢快弹跳)
 * - happy 双击/提醒 ← review 行(得意展示)
 * - sleepy 困倦 ← 方向帧点头序列(157.5°→180°→202.5°→180°)
 * - sleeping 睡眠 ← failed 行前 2 帧(闭眼低头=打盹)
 * - dragging 拖动 ← running-right 行(running-left 备用;拖动方向感知未开启)
 */

const frameModules = import.meta.glob('../../../assets/character/v2/**/*.png', {
  eager: true,
  import: 'default',
}) as Record<string, string>

const discoveredFrames = new Map<string, string[]>()
for (const path of Object.keys(frameModules).sort()) {
  const match = /character\/v2\/([^/]+)\/(\d+)\.png$/.exec(path)
  if (!match) continue
  const [, state] = match
  const list = discoveredFrames.get(state) ?? []
  list.push(frameModules[path])
  discoveredFrames.set(state, list)
}

function framesOf(state: string, indexes?: readonly number[]): readonly string[] {
  const list = discoveredFrames.get(state)
  if (!list || list.length === 0) {
    return [fallbackFrame, fallbackFrame]
  }
  if (!indexes) {
    return list
  }
  return indexes.map((index) => list[index] ?? fallbackFrame)
}

const idleFrames = framesOf('idle')
const wavingFrames = framesOf('waving')
const jumpingFrames = framesOf('jumping')
const waitingFrames = framesOf('waiting')
const runningFrames = framesOf('running')
const reviewFrames = framesOf('review')
const runningRightFrames = framesOf('running-right')
const lookRow9 = framesOf('look-row-9')
const lookRow10 = framesOf('look-row-10')

const look000 = lookRow9[0] ?? fallbackFrame
const look045 = lookRow9[2] ?? fallbackFrame
const look090 = lookRow9[4] ?? fallbackFrame
const look1575 = lookRow9[7] ?? fallbackFrame
const look180 = lookRow10[0] ?? fallbackFrame
const look2025 = lookRow10[1] ?? fallbackFrame
const look270 = lookRow10[4] ?? fallbackFrame
const look315 = lookRow10[6] ?? fallbackFrame

export const defaultCharacter: CharacterConfig = {
  id: 'girlfriend-desktop-pet-v2',
  name: '女朋友桌宠',
  defaultAnimation: 'idle',
  fallbackFrame,
  animations: {
    startup: {
      assetType: 'png-sequence',
      frames: [look180, look270, look000],
      frameDurationMs: 300,
      loop: false,
      nextAnimation: 'idle',
    },
    idle: {
      assetType: 'png-sequence',
      frames: idleFrames,
      frameDurationMs: 650,
      loop: true,
      nextAnimation: 'idle',
    },
    dazing: {
      assetType: 'png-sequence',
      frames: waitingFrames,
      frameDurationMs: 420,
      loop: false,
      nextAnimation: 'idle',
    },
    stretching: {
      assetType: 'png-sequence',
      frames: framesOf('jumping', [1, 2, 3, 2, 1]),
      frameDurationMs: 260,
      loop: false,
      nextAnimation: 'idle',
    },
    looking: {
      assetType: 'png-sequence',
      frames: [look270, look315, look000, look045, look090],
      frameDurationMs: 300,
      loop: false,
      nextAnimation: 'idle',
    },
    encouraging: {
      assetType: 'png-sequence',
      frames: wavingFrames,
      frameDurationMs: 320,
      loop: false,
      nextAnimation: 'idle',
    },
    clicked: {
      assetType: 'png-sequence',
      frames: runningFrames,
      frameDurationMs: 150,
      loop: false,
      nextAnimation: 'idle',
    },
    'clicked-alt': {
      assetType: 'png-sequence',
      frames: jumpingFrames,
      frameDurationMs: 125,
      loop: false,
      nextAnimation: 'idle',
    },
    happy: {
      assetType: 'png-sequence',
      frames: reviewFrames,
      frameDurationMs: 220,
      loop: false,
      nextAnimation: 'idle',
    },
    sleepy: {
      assetType: 'png-sequence',
      frames: [look1575, look180, look2025, look180],
      frameDurationMs: 900,
      loop: true,
      nextAnimation: null,
    },
    sleeping: {
      assetType: 'png-sequence',
      frames: framesOf('failed', [0, 1]),
      frameDurationMs: 2200,
      loop: true,
      nextAnimation: null,
    },
    dragging: {
      assetType: 'png-sequence',
      frames: runningRightFrames,
      frameDurationMs: 220,
      loop: true,
      nextAnimation: null,
    },
  },
  stateAnimations: {
    idle: 'idle',
    dazing: 'dazing',
    stretching: 'stretching',
    looking: 'looking',
    encouraging: 'encouraging',
    clicked: ['clicked', 'clicked-alt'],
    happy: 'happy',
    sleepy: 'sleepy',
    sleeping: 'sleeping',
    dragging: 'dragging',
    waking: 'startup',
  },
}
