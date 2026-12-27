import { currentClockProblem } from '../logic/clockMove'
import { clockKey } from '../logic/clockProblem'
import type { CrocSign } from '../logic/crocProblem'
import { currentDigitalProblem } from '../logic/digitalMove'
import { digitalKey } from '../logic/digitalProblem'
import { frogStart } from '../logic/frogProblem'
import { extraCompleteKindOf, type ExtraPlayKind } from '../logic/modeRegistry'
import type { ShopCoin } from '../logic/shopProblem'
import { currentTrainProblem } from '../logic/trainMove'
import { isEditableTarget, type AppState } from './sessionSnapshot'

export type SessionKeyActions = {
  closeAlbum(): void
  closeSettings(): void
  tapDigit(digit: string): void
  tapDelete(): void
  tapConfirm(): void
  seesawTapDigit(digit: string): void
  seesawTapDelete(): void
  seesawTapConfirm(): void
  bowlTapDigit(digit: string): void
  bowlTapDelete(): void
  bowlTapConfirm(): void
  frogPick(pad: number): void
  frogJump(): void
  trainTapCar(carId: string): void
  trainUndo(): void
  trainConfirm(): void
  crocChoose(sign: CrocSign): void
  squirrelTapDigit(digit: string): void
  squirrelTapDelete(): void
  squirrelTapConfirm(): void
  tenboxTapDigit(digit: string): void
  tenboxTapDelete(): void
  tenboxTapConfirm(): void
  clockChoose(key: string): void
  digitalChoose(key: string): void
  shopAddCoin(coin: ShopCoin): void
  shopUndoCoin(): void
  shopConfirm(): void
  gridTapDigit(digit: string): void
  gridTapDelete(): void
  gridTapConfirm(): void
  anotherRound(): void
  anotherSeesaw(): void
  anotherBowl(): void
  anotherFrog(): void
  anotherTrain(): void
  anotherCroc(): void
  anotherSquirrel(): void
  anotherTenbox(): void
  anotherClock(): void
  anotherDigital(): void
  anotherShop(): void
  anotherGrid(): void
}

function dispatchKeypad(
  event: KeyboardEvent,
  handlers: { digit: (d: string) => void; del: () => void; confirm: () => void },
): void {
  if (event.key >= '0' && event.key <= '9') {
    event.preventDefault()
    handlers.digit(event.key)
    return
  }
  if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault()
    handlers.del()
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    handlers.confirm()
  }
}

export function dispatchSessionKeydown(
  event: KeyboardEvent,
  state: AppState,
  actions: SessionKeyActions,
): void {
  if (state.albumOpen) {
    if (event.key === 'Escape') {
      event.preventDefault()
      actions.closeAlbum()
    }
    return
  }

  if (isEditableTarget(event.target)) return

  if (state.view === 'settings') {
    if (event.key === 'Escape') {
      event.preventDefault()
      actions.closeSettings()
    }
    return
  }

  if (state.view === 'complete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherRound()
    }
    return
  }

  const completeKind = extraCompleteKindOf(state.view)
  if (completeKind) {
    if (event.key === 'Enter') {
      event.preventDefault()
      const anotherByKind: Record<ExtraPlayKind, () => void> = {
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
      }
      anotherByKind[completeKind]()
    }
    return
  }

  const keypadMap = {
    practice: { digit: actions.tapDigit, del: actions.tapDelete, confirm: actions.tapConfirm },
    seesaw: {
      digit: actions.seesawTapDigit,
      del: actions.seesawTapDelete,
      confirm: actions.seesawTapConfirm,
    },
    bowl: { digit: actions.bowlTapDigit, del: actions.bowlTapDelete, confirm: actions.bowlTapConfirm },
    squirrel: {
      digit: actions.squirrelTapDigit,
      del: actions.squirrelTapDelete,
      confirm: actions.squirrelTapConfirm,
    },
    tenbox: {
      digit: actions.tenboxTapDigit,
      del: actions.tenboxTapDelete,
      confirm: actions.tenboxTapConfirm,
    },
    grid: { digit: actions.gridTapDigit, del: actions.gridTapDelete, confirm: actions.gridTapConfirm },
  } as const

  if (state.view in keypadMap) {
    dispatchKeypad(event, keypadMap[state.view as keyof typeof keypadMap])
    return
  }

  if (state.view === 'clock' && state.clock) {
    if (event.key >= '1' && event.key <= '4') {
      const choice = currentClockProblem(state.clock).choices[Number(event.key) - 1]
      if (choice) {
        event.preventDefault()
        actions.clockChoose(clockKey(choice))
      }
    }
    return
  }

  if (state.view === 'digital' && state.digital) {
    if (event.key >= '1' && event.key <= '4') {
      const choice = currentDigitalProblem(state.digital).choices[Number(event.key) - 1]
      if (choice) {
        event.preventDefault()
        actions.digitalChoose(digitalKey(choice))
      }
    }
    return
  }

  if (state.view === 'shop') {
    if (event.key === '1' || event.key === '5' || event.key === '0') {
      event.preventDefault()
      actions.shopAddCoin(event.key === '0' ? 10 : (Number(event.key) as ShopCoin))
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.shopUndoCoin()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.shopConfirm()
    }
    return
  }

  if (state.view === 'train' && state.train) {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.trainConfirm()
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.trainUndo()
      return
    }
    if (event.key >= '1' && event.key <= '9') {
      const targetVal = Number(event.key)
      const problem = currentTrainProblem(state.train)
      const chosen =
        problem.cars.find((car) => car.value === targetVal && !state.train!.picked.includes(car.id)) ??
        problem.cars.find((car) => car.value === targetVal && state.train!.picked.includes(car.id))
      if (chosen) {
        event.preventDefault()
        actions.trainTapCar(chosen.id)
      }
    }
    return
  }

  if (state.view === 'croc' && state.croc) {
    if (event.key === '>' || event.key === '.' || event.key === 'ArrowLeft' || event.key === '1') {
      event.preventDefault()
      actions.crocChoose('>')
      return
    }
    if (event.key === '=' || event.key === ' ' || event.key === 'ArrowDown' || event.key === '2') {
      event.preventDefault()
      actions.crocChoose('=')
      return
    }
    if (event.key === '<' || event.key === ',' || event.key === 'ArrowRight' || event.key === '3') {
      event.preventDefault()
      actions.crocChoose('<')
    }
    return
  }

  if (state.view === 'frog') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.frogJump()
      return
    }
    if (event.key >= '1' && event.key <= '9') {
      event.preventDefault()
      actions.frogPick(Number(event.key))
      return
    }
    if (event.key === '0') {
      event.preventDefault()
      actions.frogPick(10)
      return
    }
    if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && state.frog) {
      event.preventDefault()
      const problem = state.frog.problems[state.frog.index]
      const origin = problem ? frogStart(problem) : 1
      const base = state.frog.picked > 0 ? state.frog.picked : state.frog.pad || origin
      const delta = event.key === 'ArrowRight' ? 1 : -1
      let next = Math.min(10, Math.max(1, base + delta))
      if (next === origin) {
        const skip = next + delta
        if (skip >= 1 && skip <= 10) next = skip
      }
      actions.frogPick(next)
    }
  }
}
