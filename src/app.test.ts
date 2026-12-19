import { createApp, nextTick } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from './app.vue'
import { STORAGE_KEY } from './storage/appStorage'

const newerRemote = [
  { id: 'v0.7.0', version: '0.7.0', date: '2026-11-28', summary: '测试用更新' },
  { id: 'v0.6.8', version: '0.6.8', date: '2026-11-25', summary: '跷跷板左右对应算式' },
]

function mountApp() {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const vueApp = createApp(app)
  vueApp.mount(el)
  return { el, vueApp }
}

function button(el: HTMLElement, label: string) {
  const found = [...el.querySelectorAll('button')].find((node) => node.textContent?.trim() === label)
  if (!found) throw new Error(`missing button ${label}`)
  return found
}

function keypad(el: HTMLElement, label: string) {
  const found = [...el.querySelectorAll<HTMLButtonElement>('.keypad button')].find(
    (node) => node.getAttribute('aria-label') === label || node.textContent?.trim() === label,
  )
  if (!found) throw new Error(`missing keypad ${label}`)
  return found
}

function playSwitch(el: HTMLElement) {
  const found = el.querySelector('[data-play-switch]') as HTMLSelectElement | null
  if (!found) throw new Error('missing play switch')
  return found
}

function selectPlay(
  el: HTMLElement,
  kind:
    | 'practice'
    | 'seesaw'
    | 'bowl'
    | 'frog'
    | 'train'
    | 'croc'
    | 'squirrel'
    | 'tenbox'
    | 'clock'
    | 'digital'
    | 'shop'
    | 'grid',
) {
  const sel = playSwitch(el)
  sel.value = kind
  sel.dispatchEvent(new Event('change', { bubbles: true }))
}

async function flush() {
  await Promise.resolve()
  await Promise.resolve()
  await nextTick()
}

describe('界面响应', () => {
  beforeEach(() => {
    localStorage.clear()
    document.body.innerHTML = ''
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => newerRemote,
      })),
    )
  })

  afterEach(() => {
    document.body.innerHTML = ''
    localStorage.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('算式玩法内置算式范围设置按钮；全局设置页移除题目与统计，保留音效与更新并返回保留输入', async () => {
    const { el, vueApp } = mountApp()
    await nextTick()
    expect(el.textContent).toContain('第 1 / 10 题')
    expect(el.querySelector('.blank')?.textContent).toBe('?')

    // 算式玩法内点「10 以内」展开范围面板
    const rangeToggle = el.querySelector('[data-practice-range-toggle]') as HTMLButtonElement | null
    expect(rangeToggle?.textContent?.trim()).toBe('10 以内')
    rangeToggle?.click()
    await nextTick()
    expect(el.querySelector('[data-practice-range-panel]')).toBeTruthy()
    expect((el.querySelector('[data-range-input]') as HTMLInputElement | null)?.value).toBe('10')

    // 未答题时点快捷 50 立即把算式范围切到 50 以内
    ;(el.querySelector('[data-range-preset="50"]') as HTMLButtonElement).click()
    await nextTick()
    expect(rangeToggle?.textContent?.trim()).toBe('50 以内')
    ;(el.querySelector('[data-range-close]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-practice-range-panel]')).toBeNull()

    keypad(el, '3').click()
    await nextTick()
    expect(el.querySelector('.blank')?.textContent).toBe('3')

    button(el, '设置').click()
    await flush()
    expect(el.textContent).toContain('音效')
    expect(el.textContent).toContain('当前版本')
    expect(el.textContent).toContain('更新说明')
    expect(el.textContent).toContain('安装到桌面')
    expect(el.querySelector('[data-install-kind]')).toBeTruthy()
    // 全局设置页不再包含题目切换与各玩法统计
    expect(el.textContent).not.toContain('本机记录')
    expect(el.textContent).not.toContain('练习次数')
    expect(el.textContent).not.toContain('跷跷板次数')
    expect(el.querySelector('[aria-label="题目类型"]')).toBeNull()

    button(el, '返回').click()
    await nextTick()
    expect(el.querySelector('.blank')?.textContent).toBe('3')
    vueApp.unmount()
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    expect(saved.rangeMax).toBe(50)
    expect(saved.play.practice.input).toBe('3')
  })

  it('远端更新时设置下出现 popover，设置页隐藏；首题空白可直接更新', async () => {
    const replaced: string[] = []
    vi.spyOn(window.location, 'replace').mockImplementation((url) => {
      replaced.push(String(url))
    })
    const { el, vueApp } = mountApp()
    await flush()
    expect(el.textContent).toContain('更新')
    expect(el.textContent).toContain('0.7.0')
    expect(el.querySelector('.popover')).toBeTruthy()
    expect(el.querySelector('.sticky')?.textContent).toContain('更新')
    expect([...el.querySelectorAll('button')].some((node) => node.textContent?.trim() === '3')).toBe(true)

    button(el, '设置').click()
    await nextTick()
    expect(el.querySelector('.popover')).toBeNull()
    expect(el.textContent).toContain('当前版本')

    button(el, '返回').click()
    await nextTick()
    expect(el.querySelector('.popover')).toBeTruthy()

    button(el, '更新').click()
    await nextTick()
    expect(replaced.some((href) => href.includes('_reload='))).toBe(true)
    vueApp.unmount()
  })

  it('做题中点更新立即刷新，不出现二次确认；连点只触发一次', async () => {
    const replaced: string[] = []
    vi.spyOn(window.location, 'replace').mockImplementation((url) => {
      replaced.push(String(url))
    })
    const { el, vueApp } = mountApp()
    await flush()
    button(el, '3').click()
    await nextTick()
    button(el, '更新').click()
    await nextTick()
    expect(el.textContent).not.toContain('当前这轮会重新开始')
    expect(el.textContent).not.toContain('确定更新')
    expect(replaced.filter((href) => href.includes('_reload='))).toHaveLength(1)
    button(el, '更新').click()
    await nextTick()
    expect(replaced.filter((href) => href.includes('_reload='))).toHaveLength(1)
    expect((el.querySelector('.sticky button.action') as HTMLButtonElement | null)?.disabled).toBe(true)
    vueApp.unmount()
  })

  it('设置页更新入口同样立即刷新，不二次确认', async () => {
    const replaced: string[] = []
    vi.spyOn(window.location, 'replace').mockImplementation((url) => {
      replaced.push(String(url))
    })
    const { el, vueApp } = mountApp()
    await flush()
    button(el, '3').click()
    await nextTick()
    button(el, '设置').click()
    await flush()
    const action = el.querySelector('.update-box .install') as HTMLButtonElement | null
    expect(action?.textContent?.trim()).toBe('更新')
    action?.click()
    await nextTick()
    expect(el.textContent).not.toContain('当前这轮会重新开始')
    expect(el.textContent).not.toContain('确定更新')
    expect(replaced.filter((href) => href.includes('_reload='))).toHaveLength(1)
    action?.click()
    await nextTick()
    expect(replaced.filter((href) => href.includes('_reload='))).toHaveLength(1)
    expect(action?.disabled).toBe(true)
    vueApp.unmount()
  })

  it('顶栏跷跷板与算术切换保留输入，全局设置不再渲染统计列表', async () => {
    const { el, vueApp } = mountApp()
    await nextTick()
    button(el, '3').click()
    await nextTick()
    selectPlay(el, 'seesaw')
    await nextTick()
    expect(el.querySelector('[data-seesaw]')).toBeTruthy()
    expect(el.querySelector('[data-progress]')?.textContent).toBe('第 1 / 10 题')
    selectPlay(el, 'practice')
    await nextTick()
    expect(el.querySelector('.blank')?.textContent).toBe('3')
    expect(el.querySelector('[data-progress]')?.textContent).toBe('第 1 / 10 题')
    button(el, '设置').click()
    await nextTick()
    expect(el.textContent).not.toContain('跷跷板次数')
    expect(el.textContent).not.toContain('盖碗次数')
    vueApp.unmount()
    const again = mountApp()
    await nextTick()
    expect(again.el.querySelector('.blank')?.textContent).toBe('3')
    selectPlay(again.el, 'seesaw')
    await nextTick()
    expect(again.el.querySelector('[data-seesaw]')).toBeTruthy()
    selectPlay(again.el, 'practice')
    await nextTick()
    expect(again.el.querySelector('.blank')?.textContent).toBe('3')
    again.vueApp.unmount()
  })

  it('其他玩法有进展时点更新也立即刷新，不二次确认', async () => {
    const replaced: string[] = []
    vi.spyOn(window.location, 'replace').mockImplementation((url) => {
      replaced.push(String(url))
    })
    const { el, vueApp } = mountApp()
    await flush()
    selectPlay(el, 'seesaw')
    await nextTick()
    keypad(el, '2').click()
    await nextTick()
    button(el, '更新').click()
    await nextTick()
    expect(el.textContent).not.toContain('当前这轮会重新开始')
    expect(replaced.filter((href) => href.includes('_reload='))).toHaveLength(1)
    vueApp.unmount()
  })

  it('顶栏玩法下拉可互切；不含坐车且旧图标入口消失；选数不改盘面', async () => {
    const { el, vueApp } = mountApp()
    await nextTick()
    const home = playSwitch(el)
    expect(home.value).toBe('practice')
    expect([...home.options].map((item) => item.value)).toEqual([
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
    expect([...home.options].map((item) => item.textContent?.trim())).toEqual([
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
    expect(home.options[home.selectedIndex]?.textContent?.trim()).toBe('➕ 算式')
    expect(el.querySelector('[data-go-bus]')).toBeFalsy()
    expect(el.querySelector('[data-go-seesaw]')).toBeFalsy()
    expect(el.querySelector('[data-go-math]')).toBeFalsy()
    expect(el.textContent).not.toContain('一起算')
    selectPlay(el, 'seesaw')
    await nextTick()
    expect(playSwitch(el).value).toBe('seesaw')
    expect(playSwitch(el).options[playSwitch(el).selectedIndex]?.textContent?.trim()).toBe('⚖️ 跷跷板')
    expect(el.querySelector('[data-seesaw]')).toBeTruthy()
    expect(el.querySelector('[data-progress]')?.textContent).toBe('第 1 / 10 题')
    const left = el.querySelector('[data-pan="left"]')?.getAttribute('data-count')
    const right = el.querySelector('[data-pan="right"]')?.getAttribute('data-count')
    const tilt = el.querySelector('[data-seesaw]')?.getAttribute('data-tilt')
    expect(left).toMatch(/^\d+$/)
    expect(right).toMatch(/^\d+$/)
    expect(tilt).toMatch(/^-?\d+(\.\d+)?$/)
    expect(el.querySelector('[data-right-target]')).toBeTruthy()
    keypad(el, '1').click()
    await nextTick()
    expect(el.querySelector('.blank')?.textContent).toBe('1')
    expect(el.querySelector('[data-pan="left"]')?.getAttribute('data-count')).toBe(left)
    expect(el.querySelector('[data-pan="right"]')?.getAttribute('data-count')).toBe(right)
    expect(el.querySelector('[data-seesaw]')?.getAttribute('data-tilt')).toBe(tilt)
    selectPlay(el, 'bowl')
    await nextTick()
    expect(playSwitch(el).value).toBe('bowl')
    expect(playSwitch(el).options[playSwitch(el).selectedIndex]?.textContent?.trim()).toBe('🐭 小老鼠')
    expect(el.querySelector('[data-bowl]')).toBeTruthy()
    expect(el.querySelector('[data-bowl]')?.getAttribute('data-intro')).toBe('bounce')
    expect(el.querySelector('[data-bowl]')?.getAttribute('data-lid')).toBe('away')
    expect(el.querySelector('[data-progress]')?.textContent).toBe('第 1 / 10 题')
    selectPlay(el, 'frog')
    await nextTick()
    expect(playSwitch(el).value).toBe('frog')
    expect(el.querySelector('[data-pond]')).toBeTruthy()
    expect(el.querySelectorAll('[data-pad]')).toHaveLength(10)
    expect(el.querySelector('[data-frog-jump]')).toBeTruthy()
    selectPlay(el, 'train')
    await nextTick()
    expect(playSwitch(el).value).toBe('train')
    expect(el.querySelector('[data-train-stage]')).toBeTruthy()
    expect(el.querySelectorAll('[data-train-car]')).toHaveLength(5)
    selectPlay(el, 'croc')
    await nextTick()
    expect(playSwitch(el).value).toBe('croc')
    expect(el.querySelector('[data-croc-stage]')).toBeTruthy()
    expect(el.querySelectorAll('[data-croc-sign]')).toHaveLength(3)
    selectPlay(el, 'squirrel')
    await nextTick()
    expect(playSwitch(el).value).toBe('squirrel')
    expect(el.querySelector('[data-squirrel]')).toBeTruthy()
    expect(el.querySelector('[data-squirrel]')?.getAttribute('data-door')).toBe('closed')
    selectPlay(el, 'tenbox')
    await nextTick()
    expect(playSwitch(el).value).toBe('tenbox')
    expect(el.querySelector('[data-tenbox]')).toBeTruthy()
    selectPlay(el, 'clock')
    await nextTick()
    expect(playSwitch(el).value).toBe('clock')
    expect(el.querySelector('[data-clock]')).toBeTruthy()
    expect(el.querySelectorAll('[data-clock-choice]')).toHaveLength(4)
    selectPlay(el, 'digital')
    await nextTick()
    expect(playSwitch(el).value).toBe('digital')
    expect(el.querySelector('[data-digital]')).toBeTruthy()
    expect(el.querySelectorAll('[data-digital-choice]')).toHaveLength(4)
    selectPlay(el, 'shop')
    await nextTick()
    expect(playSwitch(el).value).toBe('shop')
    expect(el.querySelector('[data-shop]')).toBeTruthy()
    expect(el.querySelectorAll('[data-shop-coin]')).toHaveLength(3)
    selectPlay(el, 'grid')
    await nextTick()
    expect(playSwitch(el).value).toBe('grid')
    expect(el.querySelector('[data-grid]')).toBeTruthy()
    selectPlay(el, 'seesaw')
    await nextTick()
    expect(el.querySelector('.blank')?.textContent).toBe('1')
    selectPlay(el, 'practice')
    await nextTick()
    expect(playSwitch(el).value).toBe('practice')
    expect(el.querySelector('.practice, .eq')).toBeTruthy()
    button(el, '设置').click()
    await nextTick()
    expect(el.querySelector('[data-play-switch]')).toBeFalsy()
    expect(el.querySelector('.brand')?.textContent).toBe('设置')
    vueApp.unmount()
  })
})


