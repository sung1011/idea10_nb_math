import { createApp, nextTick, reactive } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { chooseDigitalTime, createDigitalPlay, toggleDigitalHint } from '../logic/digitalMove'
import { digitalKey, makeDigitalRound } from '../logic/digitalProblem'
import { mulberry32 } from '../logic/makeProblem'
import { createAppSession } from '../session/appSession'
import { memoryStorage } from '../storage/appStorage'
import digitalView from './digitalView.vue'

describe('⏱️ 电子表视图与会话集成', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('点时分提示显色标与图例，选正解亮对勾并触发 beep 动画', async () => {
    const round = makeDigitalRound(mulberry32(31))
    const play = reactive(createDigitalPlay(round))
    const el = document.createElement('div')
    document.body.appendChild(el)
    const app = createApp(digitalView, {
      play,
      onChoose: (key: string) => chooseDigitalTime(play, key),
      onHint: () => toggleDigitalHint(play),
    })
    app.mount(el)

    expect(el.querySelector('[data-digital]')).toBeTruthy()
    expect(el.querySelectorAll('[data-digital-choice]')).toHaveLength(4)
    expect(el.querySelector('[data-digital-legend]')).toBeNull()

    ;(el.querySelector('[data-digital-hint]') as HTMLButtonElement).click()
    await nextTick()
    expect(el.querySelector('[data-digital-tags]')).toBeTruthy()
    expect(el.querySelector('[data-digital-legend]')).toBeTruthy()

    const targetKey = digitalKey(round[0]!.target)
    ;(el.querySelector(`[data-digital-choice="${targetKey}"]`) as HTMLButtonElement).click()
    await nextTick()
    expect(play.motion).toBe('beep')
    expect(el.querySelector('[data-digital-feedback="correct"]')).toBeTruthy()
    app.unmount()
  })

  it('会话整局 10 题支持数字键 1-4 选择、发不重复贴纸并持久化恢复', () => {
    const storage = memoryStorage()
    const session = createAppSession({ storage, rng: mulberry32(42), reducedMotion: () => true })
    session.switchPlay('digital')
    expect(session.state.view).toBe('digital')

    // 用物理键盘 1-4 选第一题正确答案
    const first = session.state.digital!.problems[0]!
    const firstIdx = first.choices.findIndex((c) => digitalKey(c) === digitalKey(first.target))
    session.handleKeydown(new KeyboardEvent('keydown', { key: String(firstIdx + 1) }))
    expect(session.state.digital!.motion).toBe('beep')
    session.flushDigitalMove()
    expect(session.state.digital!.index).toBe(1)

    for (let i = 1; i < 10; i += 1) {
      const p = session.state.digital!.problems[session.state.digital!.index]!
      session.digitalChoose(digitalKey(p.target))
      session.flushDigitalMove()
    }
    expect(session.state.view).toBe('digitalComplete')
    expect(session.state.stickers.digital).not.toBe('')
    expect(session.state.stats.digitalRoundsCompleted).toBe(1)

    // 刷新后恢复完成页与贴纸
    const reloaded = createAppSession({ storage, rng: mulberry32(43), reducedMotion: () => true })
    expect(reloaded.state.view).toBe('digitalComplete')
    expect(reloaded.state.stickers.digital).toBe(session.state.stickers.digital)
    expect(reloaded.state.stats.digitalRoundsCompleted).toBe(1)

    // 完成页按回车开新一局
    reloaded.handleKeydown(new KeyboardEvent('keydown', { key: 'Enter' }))
    expect(reloaded.state.view).toBe('digital')
    expect(reloaded.state.digital!.index).toBe(0)
  })
})
