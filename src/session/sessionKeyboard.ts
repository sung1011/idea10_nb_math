import { currentStation } from '../logic/busMove'
import { currentClockProblem } from '../logic/clockMove'
import { clockKey } from '../logic/clockProblem'
import type { CrocSign } from '../logic/crocProblem'
import { frogStart } from '../logic/frogProblem'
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
  shopAddCoin(coin: ShopCoin): void
  shopUndoCoin(): void
  shopConfirm(): void
  gridTapDigit(digit: string): void
  gridTapDelete(): void
  gridTapConfirm(): void
  busTapWaiting(id: string): void
  busTapSeat(index: number): void
  busTapOff(id: string): void
  busUndo(): void
  busDepart(): void
  anotherRound(): void
  anotherBus(): void
  anotherSeesaw(): void
  anotherBowl(): void
  anotherFrog(): void
  anotherTrain(): void
  anotherCroc(): void
  anotherSquirrel(): void
  anotherTenbox(): void
  anotherClock(): void
  anotherShop(): void
  anotherGrid(): void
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
  if (state.view === 'busComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherBus()
    }
    return
  }
  if (state.view === 'seesawComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherSeesaw()
    }
    return
  }
  if (state.view === 'bowlComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherBowl()
    }
    return
  }
  if (state.view === 'frogComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherFrog()
    }
    return
  }
  if (state.view === 'trainComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherTrain()
    }
    return
  }
  if (state.view === 'crocComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherCroc()
    }
    return
  }
  if (state.view === 'squirrelComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherSquirrel()
    }
    return
  }
  if (state.view === 'tenboxComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherTenbox()
    }
    return
  }
  if (state.view === 'clockComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherClock()
    }
    return
  }
  if (state.view === 'shopComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherShop()
    }
    return
  }
  if (state.view === 'gridComplete') {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.anotherGrid()
    }
    return
  }

  if (state.view === 'tenbox') {
    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault()
      actions.tenboxTapDigit(event.key)
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.tenboxTapDelete()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.tenboxTapConfirm()
    }
    return
  }

  if (state.view === 'clock' && state.clock) {
    if (event.key >= '1' && event.key <= '4') {
      const idx = Number(event.key) - 1
      const choice = currentClockProblem(state.clock).choices[idx]
      if (choice) {
        event.preventDefault()
        actions.clockChoose(clockKey(choice))
      }
    }
    return
  }

  if (state.view === 'shop') {
    if (event.key === '1') {
      event.preventDefault()
      actions.shopAddCoin(1)
      return
    }
    if (event.key === '5') {
      event.preventDefault()
      actions.shopAddCoin(5)
      return
    }
    if (event.key === '0') {
      event.preventDefault()
      actions.shopAddCoin(10)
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

  if (state.view === 'grid') {
    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault()
      actions.gridTapDigit(event.key)
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.gridTapDelete()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.gridTapConfirm()
    }
    return
  }

  if (state.view === 'squirrel') {
    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault()
      actions.squirrelTapDigit(event.key)
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.squirrelTapDelete()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.squirrelTapConfirm()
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
      const unpicked = problem.cars.find(
        (car) => car.value === targetVal && !state.train!.picked.includes(car.id),
      )
      const pickedSame = problem.cars.find(
        (car) => car.value === targetVal && state.train!.picked.includes(car.id),
      )
      const chosen = unpicked ?? pickedSame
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
    return
  }

  if (state.view === 'bus' && state.bus) {
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.busDepart()
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.busUndo()
      return
    }
    if (event.key === 'ArrowUp' || event.key === '+') {
      event.preventDefault()
      const kind = currentStation(state.bus).kind
      if (kind === 'board' && state.bus.waiting[0]) {
        actions.busTapWaiting(state.bus.waiting[0].id)
      } else if (kind === 'alight' && state.bus.offArea[state.bus.offArea.length - 1]) {
        actions.busTapOff(state.bus.offArea[state.bus.offArea.length - 1]!.id)
      }
      return
    }
    if (event.key === 'ArrowDown' || event.key === '-') {
      event.preventDefault()
      const kind = currentStation(state.bus).kind
      if (kind === 'board') {
        actions.busUndo()
      } else {
        const idx = state.bus.seats.findIndex((seat) => seat != null)
        if (idx >= 0) actions.busTapSeat(idx)
      }
    }
    return
  }

  if (state.view === 'bowl') {
    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault()
      actions.bowlTapDigit(event.key)
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.bowlTapDelete()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.bowlTapConfirm()
    }
    return
  }

  if (state.view === 'seesaw') {
    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault()
      actions.seesawTapDigit(event.key)
      return
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      actions.seesawTapDelete()
      return
    }
    if (event.key === 'Enter') {
      event.preventDefault()
      actions.seesawTapConfirm()
    }
    return
  }

  if (state.view !== 'practice') return
  if (event.key >= '0' && event.key <= '9') {
    event.preventDefault()
    actions.tapDigit(event.key)
    return
  }
  if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault()
    actions.tapDelete()
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    actions.tapConfirm()
  }
}
