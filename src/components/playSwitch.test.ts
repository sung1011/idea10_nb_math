import { createApp, nextTick } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import playSwitch from './playSwitch.vue'
import type { PlayKind } from '../logic/playKind'

function mountSwitch(
  value: PlayKind,
  onChange: (kind: PlayKind) => void = () => {},
  progressMap?: Partial<Record<PlayKind, number>>,
) {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const vueApp = createApp(playSwitch, {
    value,
    progressMap,
    onChange,
  })
  vueApp.mount(el)
  return { el, vueApp }
}

describe('分组绘本玩法选择弹层', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('顶栏显示当前玩法胶囊，点开弹出 3 组 12 个卡片（含电子表、无坐车）、进度圆章且支持点选与 Escape 关闭', async () => {
    const picked: PlayKind[] = []
    const { el, vueApp } = mountSwitch('practice', (kind) => picked.push(kind), {
      practice: 3,
      digital: 5,
    })

    const trigger = el.querySelector('[data-play-switch]') as HTMLButtonElement
    expect(trigger.tagName).toBe('BUTTON')
    expect(trigger.getAttribute('aria-label')).toBe('玩法')
    expect(trigger.getAttribute('data-current-play')).toBe('practice')
    expect(trigger.textContent?.trim()).toBe('➕ 算式')
    expect(el.querySelector('[data-play-picker]')).toBeNull()

    trigger.click()
    await nextTick()
    expect(el.querySelector('[data-play-picker]')).toBeTruthy()
    expect([...el.querySelectorAll('[data-play-group]')].map((g) => g.getAttribute('data-play-group'))).toEqual([
      'foundation',
      'advanced',
      'life',
    ])
    const options = [...el.querySelectorAll<HTMLButtonElement>('[data-play-option]')]
    expect(options).toHaveLength(12)
    expect(el.querySelector('[data-play-option="digital"]')).toBeTruthy()
    expect(el.querySelector('[data-play-option="bus"]')).toBeNull()
    expect(el.querySelector('[data-play-progress="practice"]')?.textContent?.trim()).toBe('第 3 题')
    expect(el.querySelector('[data-play-progress="digital"]')?.textContent?.trim()).toBe('第 5 题')

    // Escape 关闭弹层
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(el.querySelector('[data-play-picker]')).toBeNull()

    // 再次打开并选择电子表
    trigger.click()
    await nextTick()
    ;(el.querySelector('[data-play-option="digital"]') as HTMLButtonElement).click()
    await nextTick()
    expect(picked).toEqual(['digital'])
    expect(el.querySelector('[data-play-picker]')).toBeNull()
    vueApp.unmount()

    for (const [kind, label] of [
      ['seesaw', '⚖️ 跷跷板'],
      ['bowl', '🐭 小老鼠'],
      ['frog', '🐸 青蛙'],
      ['train', '🚂 小火车'],
      ['croc', '🐊 小鳄鱼'],
      ['squirrel', '🐿️ 小松鼠'],
      ['tenbox', '📦 凑十箱'],
      ['clock', '🕰️ 小闹钟'],
      ['digital', '⏱️ 电子表'],
      ['shop', '🛒 小卖部'],
      ['grid', '🧩 百数表'],
    ] as const) {
      const mounted = mountSwitch(kind)
      const btn = mounted.el.querySelector('[data-play-switch]') as HTMLButtonElement
      expect(btn.getAttribute('data-current-play')).toBe(kind)
      expect(btn.textContent?.trim()).toBe(label)
      mounted.vueApp.unmount()
    }
  })
})
