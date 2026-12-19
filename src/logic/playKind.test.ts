import { describe, expect, it } from 'vitest'
import { isPlayKind, PLAY_OPTIONS, playKindOf } from './playKind'

describe('玩法种类', () => {
  it('完成页与进行中同属一个玩法', () => {
    expect(playKindOf('practice')).toBe('practice')
    expect(playKindOf('complete')).toBe('practice')
    expect(playKindOf('seesaw')).toBe('seesaw')
    expect(playKindOf('seesawComplete')).toBe('seesaw')
    expect(playKindOf('bowl')).toBe('bowl')
    expect(playKindOf('bowlComplete')).toBe('bowl')
    expect(playKindOf('frog')).toBe('frog')
    expect(playKindOf('frogComplete')).toBe('frog')
    expect(playKindOf('train')).toBe('train')
    expect(playKindOf('trainComplete')).toBe('train')
    expect(playKindOf('croc')).toBe('croc')
    expect(playKindOf('crocComplete')).toBe('croc')
    expect(playKindOf('squirrel')).toBe('squirrel')
    expect(playKindOf('squirrelComplete')).toBe('squirrel')
    expect(playKindOf('tenbox')).toBe('tenbox')
    expect(playKindOf('tenboxComplete')).toBe('tenbox')
    expect(playKindOf('clock')).toBe('clock')
    expect(playKindOf('clockComplete')).toBe('clock')
    expect(playKindOf('digital')).toBe('digital')
    expect(playKindOf('digitalComplete')).toBe('digital')
    expect(playKindOf('shop')).toBe('shop')
    expect(playKindOf('shopComplete')).toBe('shop')
    expect(playKindOf('grid')).toBe('grid')
    expect(playKindOf('gridComplete')).toBe('grid')
    expect(playKindOf('bus')).toBeNull()
    expect(playKindOf('settings')).toBeNull()
  })

  it('下拉十二项含电子表且紧跟小闹钟后', () => {
    expect(PLAY_OPTIONS.map((item) => item.id)).toEqual([
      'practice',
      'seesaw',
      'bowl',
      'frog',
      'train',
      'croc',
      'squirrel',
      'tenbox',
      'clock',
      'digital',
      'shop',
      'grid',
    ])
    expect(PLAY_OPTIONS.map((item) => item.label)).toEqual([
      '➕ 算式',
      '⚖️ 跷跷板',
      '🐭 小老鼠',
      '🐸 青蛙',
      '🚂 小火车',
      '🐊 小鳄鱼',
      '🐿️ 小松鼠',
      '📦 凑十箱',
      '🕰️ 小闹钟',
      '⏱️ 电子表',
      '🛒 小卖部',
      '🧩 百数表',
    ])
    expect(isPlayKind('practice')).toBe(true)
    expect(isPlayKind('tenbox')).toBe(true)
    expect(isPlayKind('clock')).toBe(true)
    expect(isPlayKind('digital')).toBe(true)
    expect(isPlayKind('shop')).toBe(true)
    expect(isPlayKind('grid')).toBe(true)
    expect(isPlayKind('bus')).toBe(false)
    expect(isPlayKind('math')).toBe(false)
  })
})
