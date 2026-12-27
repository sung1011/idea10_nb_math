import { createApp, nextTick, reactive } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { mulberry32 } from '../logic/makeProblem'
import {
  confirmSquirrel,
  createSquirrelPlay,
  restoreSquirrel,
  tapSquirrelDelete,
  tapSquirrelDigit,
  toggleSquirrelHint,
} from '../logic/squirrelMove'
import { makeSquirrelRound } from '../logic/squirrelProblem'
import { createAppSession } from '../session/appSession'
import { memoryStorage } from '../storage/appStorage'
import squirrelView from './squirrelView.vue'

function keypadButton(el: HTMLElement, label: string): HTMLButtonElement {
  const found = [...el.querySelectorAll<HTMLButtonElement>('.keypad button')].find(
    (node) => node.getAttribute('aria-label') === label || node.textContent?.trim() === label,
  )
  if (!found) throw new Error(`missing keypad button ${label}`)
  return found
}

describe('小松鼠两步存松果视图与会话集成', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('三格木牌渲染、点看第一步仅提示中间数 mid 不开门不泄露答案，答对才开树洞门展示十格阵松果', async () => {
    const round = makeSquirrelRound('mix', mulberry32(15))
    round[0] = {
      start: 5,
      op1: '+',
      step1: 3,
      mid: 8,
      op2: '-',
      step2: 2,
      answer: 6,
    }
    const play = reactive(createSquirrelPlay(round))
    const el = document.createElement('div')
    document.body.appendChild(el)
    let spoken = 0
    const app = createApp(squirrelView, {
      play,
      onDigit: (digit: string) => tapSquirrelDigit(play, digit),
      onDel: () => tapSquirrelDelete(play),
      onConfirm: () => confirmSquirrel(play),
      onHint: () => toggleSquirrelHint(play),
      onSpeak: () => {
        spoken += 1
      },
    })
    app.mount(el)

    expect(el.querySelector('[data-squirrel-start]')?.getAttribute('data-count')).toBe('5')
    expect(el.querySelector('[data-squirrel-step="1"]')?.textContent).toContain('+3')
    expect(el.querySelector('[data-squirrel-step="2"]')?.textContent).toContain('-2')
    expect(el.querySelector('[data-squirrel]')?.getAttribute('data-door')).toBe('closed')
    expect(el.querySelector('[data-squirrel-mid]')).toBeNull()

    ;(el.querySelector('[data-squirrel-start]') as HTMLButtonElement).click()
    expect(spoken).toBe(1)

    // 点「看第一步」只显示中间数 8，树洞门依然关闭、空格依然是 ?
    ;(el.querySelector('[data-squirrel-hint]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-squirrel-mid]')?.getAttribute('data-mid')).toBe('8')
    expect(el.querySelector('[data-squirrel]')?.getAttribute('data-door')).toBe('closed')
    expect(el.querySelector('[data-squirrel-blank]')?.textContent?.trim()).toBe('?')
    expect(el.querySelector('[data-squirrel-acorns]')).toBeNull()

    // 答错不开门，展示重来徽章
    keypadButton(el, '7').click()
    await nextTick()
    keypadButton(el, '确定').click()
    await nextTick()
    expect(play.motion).toBe('shake')
    expect(el.querySelector('[data-squirrel]')?.getAttribute('data-door')).toBe('closed')
    expect(el.querySelector('[data-squirrel-feedback="wrong"]')).toBeTruthy()

    restoreSquirrel(play)
    await nextTick()

    // 答对打开树洞木门，里头露出 6 颗松果
    keypadButton(el, '6').click()
    await nextTick()
    keypadButton(el, '确定').click()
    await nextTick()
    expect(play.motion).toBe('cheer')
    expect(el.querySelector('[data-squirrel]')?.getAttribute('data-door')).toBe('open')
    expect(el.querySelector('[data-squirrel-acorns]')?.getAttribute('data-count')).toBe('6')
    expect(el.querySelectorAll('[data-stored-acorn]')).toHaveLength(6)
    expect(el.querySelector('[data-squirrel-feedback="correct"]')).toBeTruthy()

    app.unmount()
  })

  it('会话整局 10 题完成发贴纸、持久化恢复、联动加减法设置并计入本机统计', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(41), reducedMotion: () => true })

    session.switchPlay('squirrel')
    expect(session.state.view).toBe('squirrel')

    // 第一题使用一次看第一步提示
    session.squirrelToggleHint()
    expect(session.state.squirrel?.showHint).toBe(true)

    for (let step = 0; step < 10; step += 1) {
      const p = session.state.squirrel!.problems[session.state.squirrel!.index]!
      for (const ch of String(p.answer)) {
        session.squirrelTapDigit(ch)
      }
      session.squirrelTapConfirm()
      session.flushSquirrelMove()
    }

    expect(session.state.view).toBe('squirrelComplete')
    expect(session.state.stickers.squirrel).not.toBe('')
    expect(session.unlockedStickers()).toContain(session.state.stickers.squirrel)
    expect(session.state.stats.squirrelRoundsCompleted).toBe(1)
    expect(session.state.stats.squirrelFirstTryCorrect).toBe(10)
    expect(session.state.stats.squirrelHintCount).toBe(1)

    // 刷新恢复仍是 squirrelComplete 且贴纸与统计不变
    const reloaded = createAppSession({ storage, rng: mulberry32(77), reducedMotion: () => true })
    expect(reloaded.state.view).toBe('squirrelComplete')
    expect(reloaded.state.stickers.squirrel).toBe(session.state.stickers.squirrel)
    expect(reloaded.state.stats.squirrelRoundsCompleted).toBe(1)

    // 家长切到纯连减模式且未有进行中进度时，重开新局全部为连减
    reloaded.anotherSquirrel()
    expect(reloaded.state.view).toBe('squirrel')
    reloaded.openSettings()
    reloaded.setMode('sub')
    reloaded.closeSettings()
    expect(reloaded.state.view).toBe('squirrel')
    expect(reloaded.state.squirrel!.problems.every((p) => p.op1 === '-' && p.op2 === '-')).toBe(true)
  })
})
