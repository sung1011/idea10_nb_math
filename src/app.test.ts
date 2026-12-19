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
  const found = el.querySelector('[data-play-switch]') as HTMLButtonElement | null
  if (!found) throw new Error('missing play switch')
  return found
}

async function flush() {
  await vi.dynamicImportSettled()
  await Promise.resolve()
  await Promise.resolve()
  await nextTick()
}

async function selectPlay(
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
  const trigger = playSwitch(el)
  if (!el.querySelector('[data-play-picker]')) {
    trigger.click()
    await nextTick()
  }
  const opt = el.querySelector(`[data-play-option="${kind}"]`) as HTMLButtonElement | null
  if (!opt) throw new Error(`missing play option ${kind}`)
  opt.click()
  await flush()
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
    await flush()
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
    await selectPlay(el, 'seesaw')
    expect(el.querySelector('[data-seesaw]')).toBeTruthy()
    expect(el.querySelector('[data-progress]')?.textContent).toBe('第 1 / 10 题')
    await selectPlay(el, 'practice')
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
    await selectPlay(again.el, 'seesaw')
    expect(again.el.querySelector('[data-seesaw]')).toBeTruthy()
    await selectPlay(again.el, 'practice')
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
    await selectPlay(el, 'seesaw')
    keypad(el, '2').click()
    await nextTick()
    button(el, '更新').click()
    await nextTick()
    expect(el.textContent).not.toContain('当前这轮会重新开始')
    expect(replaced.filter((href) => href.includes('_reload='))).toHaveLength(1)
    vueApp.unmount()
  })

  it('顶栏玩法分组弹层可互切；不含坐车含电子表且旧图标入口消失；选数不改盘面', async () => {
    const { el, vueApp } = mountApp()
    await nextTick()
    const home = playSwitch(el)
    expect(home.getAttribute('data-current-play')).toBe('practice')
    expect(home.textContent?.trim()).toBe('➕ 算式')
    home.click()
    await nextTick()
    expect(el.querySelectorAll('[data-play-group]')).toHaveLength(3)
    expect(el.querySelectorAll('[data-play-option]')).toHaveLength(12)
    expect(el.querySelector('[data-play-option="digital"]')).toBeTruthy()
    expect(el.querySelector('[data-play-option="bus"]')).toBeNull()
    expect(el.querySelector('[data-go-bus]')).toBeFalsy()
    expect(el.querySelector('[data-go-seesaw]')).toBeFalsy()
    expect(el.querySelector('[data-go-math]')).toBeFalsy()
    expect(el.textContent).not.toContain('一起算')
    await selectPlay(el, 'seesaw')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('seesaw')
    expect(playSwitch(el).textContent?.trim()).toBe('⚖️ 跷跷板')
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
    await selectPlay(el, 'bowl')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('bowl')
    expect(playSwitch(el).textContent?.trim()).toBe('🐭 小老鼠')
    expect(el.querySelector('[data-bowl]')).toBeTruthy()
    expect(el.querySelector('[data-bowl]')?.getAttribute('data-intro')).toBe('bounce')
    expect(el.querySelector('[data-bowl]')?.getAttribute('data-lid')).toBe('away')
    expect(el.querySelector('[data-progress]')?.textContent).toBe('第 1 / 10 题')
    await selectPlay(el, 'frog')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('frog')
    expect(el.querySelector('[data-pond]')).toBeTruthy()
    expect(el.querySelectorAll('[data-pad]')).toHaveLength(10)
    expect(el.querySelector('[data-frog-jump]')).toBeTruthy()
    await selectPlay(el, 'train')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('train')
    expect(el.querySelector('[data-train-stage]')).toBeTruthy()
    expect(el.querySelectorAll('[data-train-car]')).toHaveLength(5)
    await selectPlay(el, 'croc')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('croc')
    expect(el.querySelector('[data-croc-stage]')).toBeTruthy()
    expect(el.querySelectorAll('[data-croc-sign]')).toHaveLength(3)
    await selectPlay(el, 'squirrel')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('squirrel')
    expect(el.querySelector('[data-squirrel]')).toBeTruthy()
    expect(el.querySelector('[data-squirrel]')?.getAttribute('data-door')).toBe('closed')
    await selectPlay(el, 'tenbox')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('tenbox')
    expect(el.querySelector('[data-tenbox]')).toBeTruthy()
    await selectPlay(el, 'clock')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('clock')
    expect(el.querySelector('[data-clock]')).toBeTruthy()
    expect(el.querySelectorAll('[data-clock-choice]')).toHaveLength(4)
    await selectPlay(el, 'digital')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('digital')
    expect(el.querySelector('[data-digital]')).toBeTruthy()
    expect(el.querySelectorAll('[data-digital-choice]')).toHaveLength(4)
    await selectPlay(el, 'shop')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('shop')
    expect(el.querySelector('[data-shop]')).toBeTruthy()
    expect(el.querySelectorAll('[data-shop-coin]')).toHaveLength(3)
    await selectPlay(el, 'grid')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('grid')
    expect(el.querySelector('[data-grid]')).toBeTruthy()
    await selectPlay(el, 'seesaw')
    expect(el.querySelector('.blank')?.textContent).toBe('1')
    await selectPlay(el, 'practice')
    expect(playSwitch(el).getAttribute('data-current-play')).toBe('practice')
    expect(el.querySelector('.practice, .eq')).toBeTruthy()
    button(el, '设置').click()
    await nextTick()
    expect(el.querySelector('[data-play-switch]')).toBeFalsy()
    expect(el.querySelector('.brand')?.textContent).toBe('设置')
    vueApp.unmount()
  })
})

