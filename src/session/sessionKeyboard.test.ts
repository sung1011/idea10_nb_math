import { describe, expect, it, vi } from 'vitest'
import { EXTRA_PLAY_KINDS } from '../logic/modeRegistry'
import { mulberry32 } from '../logic/makeProblem'
import { memoryStorage } from '../storage/appStorage'
import { createAppSession } from './appSession'
import { dispatchSessionKeydown, type SessionKeyActions } from './sessionKeyboard'

function mockActions(): SessionKeyActions {
  return {
    closeAlbum: vi.fn(),
    closeSettings: vi.fn(),
    tapDigit: vi.fn(),
    tapDelete: vi.fn(),
    tapConfirm: vi.fn(),
    seesawTapDigit: vi.fn(),
    seesawTapDelete: vi.fn(),
    seesawTapConfirm: vi.fn(),
    bowlTapDigit: vi.fn(),
    bowlTapDelete: vi.fn(),
    bowlTapConfirm: vi.fn(),
    frogPick: vi.fn(),
    frogJump: vi.fn(),
    trainTapCar: vi.fn(),
    trainUndo: vi.fn(),
    trainConfirm: vi.fn(),
    crocChoose: vi.fn(),
    squirrelTapDigit: vi.fn(),
    squirrelTapDelete: vi.fn(),
    squirrelTapConfirm: vi.fn(),
    tenboxTapDigit: vi.fn(),
    tenboxTapDelete: vi.fn(),
    tenboxTapConfirm: vi.fn(),
    clockChoose: vi.fn(),
    digitalChoose: vi.fn(),
    shopAddCoin: vi.fn(),
    shopUndoCoin: vi.fn(),
    shopConfirm: vi.fn(),
    gridTapDigit: vi.fn(),
    gridTapDelete: vi.fn(),
    gridTapConfirm: vi.fn(),
    anotherRound: vi.fn(),
    anotherSeesaw: vi.fn(),
    anotherBowl: vi.fn(),
    anotherFrog: vi.fn(),
    anotherTrain: vi.fn(),
    anotherCroc: vi.fn(),
    anotherSquirrel: vi.fn(),
    anotherTenbox: vi.fn(),
    anotherClock: vi.fn(),
    anotherDigital: vi.fn(),
    anotherShop: vi.fn(),
    anotherGrid: vi.fn(),
  }
}

const key = (k: string) => new KeyboardEvent('keydown', { key: k, cancelable: true })

describe('sessionKeyboard 全玩法快捷键分派', () => {
  it('贴纸册、设置页、可编辑输入框拦截规则', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(1) })
    const actions = mockActions()

    session.state.albumOpen = true
    dispatchSessionKeydown(key('5'), session.state, actions)
    expect(actions.tapDigit).not.toHaveBeenCalled()
    dispatchSessionKeydown(key('Escape'), session.state, actions)
    expect(actions.closeAlbum).toHaveBeenCalledTimes(1)
    session.state.albumOpen = false

    const input = document.createElement('input')
    const evt = key('5')
    Object.defineProperty(evt, 'target', { value: input })
    dispatchSessionKeydown(evt, session.state, actions)
    expect(actions.tapDigit).not.toHaveBeenCalled()

    session.state.view = 'settings'
    dispatchSessionKeydown(key('Enter'), session.state, actions)
    expect(actions.closeSettings).not.toHaveBeenCalled()
    dispatchSessionKeydown(key('Escape'), session.state, actions)
    expect(actions.closeSettings).toHaveBeenCalledTimes(1)
  })

  it('12 个完成页按 Enter 触发各自再玩一轮', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(2) })
    const actions = mockActions()

    session.state.view = 'complete'
    dispatchSessionKeydown(key('Enter'), session.state, actions)
    expect(actions.anotherRound).toHaveBeenCalledTimes(1)

    const map = {
      seesaw: actions.anotherSeesaw,
      bowl: actions.anotherBowl,
      frog: actions.anotherFrog,
      train: actions.anotherTrain,
      croc: actions.anotherCroc,
      squirrel: actions.anotherSquirrel,
      tenbox: actions.anotherTenbox,
      clock: actions.anotherClock,
      digital: actions.anotherDigital,
      shop: actions.anotherShop,
      grid: actions.anotherGrid,
    } as const

    for (const kind of EXTRA_PLAY_KINDS) {
      session.state.view = `${kind}Complete`
      dispatchSessionKeydown(key('a'), session.state, actions)
      expect(map[kind]).not.toHaveBeenCalled()
      dispatchSessionKeydown(key('Enter'), session.state, actions)
      expect(map[kind]).toHaveBeenCalledTimes(1)
    }
  })

  it('6 套数字键盘类玩法（practice/seesaw/bowl/squirrel/tenbox/grid）均响应数字/退格/确认', () => {
    const session = createAppSession({ storage: memoryStorage(), rng: mulberry32(3) })
    const actions = mockActions()
    const pairs = [
      ['practice', actions.tapDigit, actions.tapDelete, actions.tapConfirm],
      ['seesaw', actions.seesawTapDigit, actions.seesawTapDelete, actions.seesawTapConfirm],
      ['bowl', actions.bowlTapDigit, actions.bowlTapDelete, actions.bowlTapConfirm],
      ['squirrel', actions.squirrelTapDigit, actions.squirrelTapDelete, actions.squirrelTapConfirm],
      ['tenbox', actions.tenboxTapDigit, actions.tenboxTapDelete, actions.tenboxTapConfirm],
      ['grid', actions.gridTapDigit, actions.gridTapDelete, actions.gridTapConfirm],
    ] as const

    for (const [view, onDigit, onDel, onConfirm] of pairs) {
      session.state.view = view
      dispatchSessionKeydown(key('7'), session.state, actions)
      dispatchSessionKeydown(key('Backspace'), session.state, actions)
      dispatchSessionKeydown(key('Delete'), session.state, actions)
      dispatchSessionKeydown(key('Enter'), session.state, actions)
      expect(onDigit).toHaveBeenCalledWith('7')
      expect(onDel).toHaveBeenCalledTimes(2)
      expect(onConfirm).toHaveBeenCalledTimes(1)
    }
  })

  it('小闹钟、电子表、小卖部、小火车、小鳄鱼、青蛙专属快捷键', () => {
    const session = createAppSession({
      storage: memoryStorage(),
      rng: mulberry32(4),
      reducedMotion: () => true,
    })
    const actions = mockActions()

    // clock & digital
    session.switchPlay('clock')
    dispatchSessionKeydown(key('2'), session.state, actions)
    expect(actions.clockChoose).toHaveBeenCalledTimes(1)

    session.switchPlay('digital')
    dispatchSessionKeydown(key('3'), session.state, actions)
    expect(actions.digitalChoose).toHaveBeenCalledTimes(1)

    // shop
    session.switchPlay('shop')
    dispatchSessionKeydown(key('1'), session.state, actions)
    dispatchSessionKeydown(key('5'), session.state, actions)
    dispatchSessionKeydown(key('0'), session.state, actions)
    dispatchSessionKeydown(key('Backspace'), session.state, actions)
    dispatchSessionKeydown(key('Enter'), session.state, actions)
    expect(actions.shopAddCoin).toHaveBeenNthCalledWith(1, 1)
    expect(actions.shopAddCoin).toHaveBeenNthCalledWith(2, 5)
    expect(actions.shopAddCoin).toHaveBeenNthCalledWith(3, 10)
    expect(actions.shopUndoCoin).toHaveBeenCalledTimes(1)
    expect(actions.shopConfirm).toHaveBeenCalledTimes(1)

    // train
    session.switchPlay('train')
    const car = session.state.train!.problems[0]!.cars[0]!
    dispatchSessionKeydown(key(String(car.value)), session.state, actions)
    expect(actions.trainTapCar).toHaveBeenCalledWith(car.id)
    session.state.train!.picked = [car.id]
    dispatchSessionKeydown(key(String(car.value)), session.state, actions)
    dispatchSessionKeydown(key('Backspace'), session.state, actions)
    dispatchSessionKeydown(key('Enter'), session.state, actions)
    expect(actions.trainUndo).toHaveBeenCalledTimes(1)
    expect(actions.trainConfirm).toHaveBeenCalledTimes(1)

    // croc
    session.switchPlay('croc')
    dispatchSessionKeydown(key('>'), session.state, actions)
    dispatchSessionKeydown(key('='), session.state, actions)
    dispatchSessionKeydown(key('<'), session.state, actions)
    expect(actions.crocChoose).toHaveBeenNthCalledWith(1, '>')
    expect(actions.crocChoose).toHaveBeenNthCalledWith(2, '=')
    expect(actions.crocChoose).toHaveBeenNthCalledWith(3, '<')

    // frog
    session.switchPlay('frog')
    dispatchSessionKeydown(key('4'), session.state, actions)
    dispatchSessionKeydown(key('0'), session.state, actions)
    dispatchSessionKeydown(key('ArrowRight'), session.state, actions)
    dispatchSessionKeydown(key('ArrowLeft'), session.state, actions)
    dispatchSessionKeydown(key('Enter'), session.state, actions)
    expect(actions.frogPick).toHaveBeenCalledWith(4)
    expect(actions.frogPick).toHaveBeenCalledWith(10)
    expect(actions.frogJump).toHaveBeenCalledTimes(1)
  })
})
