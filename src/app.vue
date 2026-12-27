<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, reactive, watchEffect } from 'vue'
import playSwitch from './components/playSwitch.vue'
import roundComplete from './components/roundComplete.vue'
import updatePopover from './components/updatePopover.vue'
import { useAppVersions } from './composables/useAppVersions'
import { useInstallPrompt } from './composables/useInstallPrompt'
import { scheduleIdlePrefetch } from './logic/idlePrefetch'
import { playKindOf } from './logic/playKind'
import {
  displayStickerId,
  resolveStickerCounts,
  resolveUnlockedStickers,
} from './logic/stickerPool'
import { createAppSession } from './session/appSession'
import {
  hasRoundProgress,
  playProgressMap,
  totalCompletedRounds,
} from './session/sessionSnapshot'
import completeView from './views/completeView.vue'
import practiceView from './views/practiceView.vue'

// 非默认玩法、设置页与贴纸册按需懒加载，显著缩小首屏 JS 体积；
// 首屏空闲后再按玩法顺序逐个预取，首次切换不卡、断网前也已就绪。
const lazyLoaders = {
  seesaw: () => import('./views/seesawView.vue'),
  bowl: () => import('./views/bowlView.vue'),
  frog: () => import('./views/frogView.vue'),
  train: () => import('./views/trainView.vue'),
  croc: () => import('./views/crocView.vue'),
  squirrel: () => import('./views/squirrelView.vue'),
  tenbox: () => import('./views/tenboxView.vue'),
  clock: () => import('./views/clockView.vue'),
  digital: () => import('./views/digitalView.vue'),
  shop: () => import('./views/shopView.vue'),
  grid: () => import('./views/gridView.vue'),
  settings: () => import('./views/parentSettingsView.vue'),
  album: () => import('./components/stickerAlbum.vue'),
  rest: () => import('./components/restReminder.vue'),
}
const seesawView = defineAsyncComponent(lazyLoaders.seesaw)
const bowlView = defineAsyncComponent(lazyLoaders.bowl)
const frogView = defineAsyncComponent(lazyLoaders.frog)
const trainView = defineAsyncComponent(lazyLoaders.train)
const crocView = defineAsyncComponent(lazyLoaders.croc)
const squirrelView = defineAsyncComponent(lazyLoaders.squirrel)
const tenboxView = defineAsyncComponent(lazyLoaders.tenbox)
const clockView = defineAsyncComponent(lazyLoaders.clock)
const digitalView = defineAsyncComponent(lazyLoaders.digital)
const shopView = defineAsyncComponent(lazyLoaders.shop)
const gridView = defineAsyncComponent(lazyLoaders.grid)
const parentSettingsView = defineAsyncComponent(lazyLoaders.settings)
const stickerAlbum = defineAsyncComponent(lazyLoaders.album)
const restReminder = defineAsyncComponent(lazyLoaders.rest)

const session = createAppSession()
const state = reactive(session.state)
const problem = computed(() => state.problems[state.index])
const practiceHasProgress = computed(() => hasRoundProgress(state))
const progressMap = computed(() => playProgressMap(state))
const versions = useAppVersions()
const install = useInstallPrompt()
const { pending, history, updating, applyUpdate } = versions
const {
  showInstall,
  kind: installKind,
  guide: installGuide,
  prompting: installBusy,
  requestInstall,
} = install
const showUpdate = computed(() => state.view !== 'settings' && pending.value.length > 0)
const playKind = computed(() => playKindOf(state.view))
const mathStickerId = computed(() => displayStickerId(state.stickerId, false))

const activeRoundComplete = computed<{ stickerId: string; again: () => void } | null>(() => {
  switch (state.view) {
    case 'seesawComplete':
      return { stickerId: displayStickerId(state.seesawSticker, true), again: session.anotherSeesaw }
    case 'bowlComplete':
      return { stickerId: displayStickerId(state.bowlSticker, true), again: session.anotherBowl }
    case 'frogComplete':
      return { stickerId: displayStickerId(state.frogSticker, true), again: session.anotherFrog }
    case 'trainComplete':
      return { stickerId: displayStickerId(state.trainSticker, true), again: session.anotherTrain }
    case 'crocComplete':
      return { stickerId: displayStickerId(state.crocSticker, true), again: session.anotherCroc }
    case 'squirrelComplete':
      return { stickerId: displayStickerId(state.squirrelSticker, true), again: session.anotherSquirrel }
    case 'tenboxComplete':
      return { stickerId: displayStickerId(state.tenboxSticker, true), again: session.anotherTenbox }
    case 'clockComplete':
      return { stickerId: displayStickerId(state.clockSticker, true), again: session.anotherClock }
    case 'digitalComplete':
      return { stickerId: displayStickerId(state.digitalSticker, true), again: session.anotherDigital }
    case 'shopComplete':
      return { stickerId: displayStickerId(state.shopSticker, true), again: session.anotherShop }
    case 'gridComplete':
      return { stickerId: displayStickerId(state.gridSticker, true), again: session.anotherGrid }
    default:
      return null
  }
})

const unlockedList = computed(() =>
  resolveUnlockedStickers({
    saved: state.stats.unlockedStickers,
    bag: state.stickerBag,
    totalCompletedRounds: totalCompletedRounds(state.stats),
    activeIds: [
      state.stickerId || undefined,
      state.seesawSticker || undefined,
      state.bowlSticker || undefined,
      state.frogSticker || undefined,
      state.trainSticker || undefined,
      state.crocSticker || undefined,
      state.squirrelSticker || undefined,
      state.tenboxSticker || undefined,
      state.clockSticker || undefined,
      state.digitalSticker || undefined,
      state.shopSticker || undefined,
      state.gridSticker || undefined,
    ],
  }),
)
const stickerCounts = computed(() =>
  resolveStickerCounts({
    saved: state.stats.stickerCounts,
    unlocked: unlockedList.value,
  }),
)

function onKey(event: KeyboardEvent) {
  session.handleKeydown(event)
}

function onUpdate() {
  applyUpdate()
}

function onOuterPointer(event: MouseEvent) {
  if (state.view !== 'settings') return
  const target = event.target as HTMLElement | null
  if (!target) return
  if (target === document.body || target === document.documentElement || target.id === 'app') {
    session.closeSettings()
  }
}

// 家长「柔和动画」：给根节点挂 calm-motion，全局关闭 CSS 动效
watchEffect(() => {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('calm-motion', state.stats.calmMotion === true)
})

let cancelPrefetch: () => void = () => undefined

onMounted(() => {
  window.addEventListener('keydown', onKey)
  window.addEventListener('click', onOuterPointer)
  if (import.meta.env.PROD) {
    cancelPrefetch = scheduleIdlePrefetch(Object.values(lazyLoaders))
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('click', onOuterPointer)
  cancelPrefetch()
  session.dispose()
})
</script>

<template>
  <div class="shell">
    <header class="top">
      <play-switch
        v-if="playKind"
        :value="playKind"
        :progress-map="progressMap"
        @change="session.switchPlay"
      />
      <p v-else class="brand">设置</p>
      <div v-if="state.view !== 'settings'" class="gear-wrap">
        <button
          type="button"
          class="album-trigger"
          data-top-album
          aria-label="贴纸册"
          @click="session.openAlbum()"
        >
          <svg class="star-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2.4 L14.9 8.3 L21.4 9.2 L16.7 13.8 L17.8 20.3 L12 17.2 L6.2 20.3 L7.3 13.8 L2.6 9.2 L9.1 8.3 Z"
              fill="#f6c453"
              stroke="#3b2a1a"
              stroke-width="2"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          class="gear"
          aria-label="设置"
          @click="session.openSettings()"
        >
          <svg class="gear-icon" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="6.2" fill="#f4a261" stroke="#3b2a1a" stroke-width="1.8" />
            <circle cx="10" cy="10" r="2.5" fill="#fffdf8" stroke="#3b2a1a" stroke-width="1.6" />
            <path
              d="M10 1.6v2.1M10 16.3v2.1M1.6 10h2.1M16.3 10h2.1M4.1 4.1l1.5 1.5M14.4 14.4l1.5 1.5M15.9 4.1l-1.5 1.5M5.6 14.4l-1.5 1.5"
              stroke="#3b2a1a"
              stroke-width="2"
              stroke-linecap="round"
            />
          </svg>
          <span>设置</span>
        </button>
        <update-popover
          v-if="showUpdate"
          :pending="pending"
          :updating="updating"
          @update="onUpdate"
        />
      </div>
    </header>

    <practice-view
      v-if="state.view === 'practice' && problem"
      :problem="problem"
      :index="state.index"
      :total="state.problems.length"
      :input="state.input"
      :show-hint="state.showHint"
      :feedback="state.feedback"
      :locked="state.locked"
      :range-max="state.stats.rangeMax"
      :mode="state.mode"
      :has-progress="practiceHasProgress"
      @digit="session.tapDigit"
      @del="session.tapDelete"
      @confirm="session.tapConfirm"
      @hint="session.toggleHint"
      @range="session.applyPracticeRange"
      @mode="session.applyPracticeMode"
      @restart-range="session.restartPracticeRound"
    />

    <complete-view
      v-else-if="state.view === 'complete'"
      :sticker-id="mathStickerId"
      :emoji="mathStickerId ? '' : state.stickerEmoji"
      :unlocked-count="unlockedList.length"
      @again="session.anotherRound"
      @album="session.openAlbum"
    />

    <seesaw-view
      v-else-if="state.view === 'seesaw' && state.seesaw"
      :play="state.seesaw"
      @digit="session.seesawTapDigit"
      @del="session.seesawTapDelete"
      @confirm="session.seesawTapConfirm"
      @help="session.seesawHelp"
    />

    <bowl-view
      v-else-if="state.view === 'bowl' && state.bowl"
      :play="state.bowl"
      @digit="session.bowlTapDigit"
      @del="session.bowlTapDelete"
      @confirm="session.bowlTapConfirm"
      @help="session.bowlHelp"
    />

    <frog-view
      v-else-if="state.view === 'frog' && state.frog"
      :play="state.frog"
      @pick="session.frogPick"
      @jump="session.frogJump"
    />

    <train-view
      v-else-if="state.view === 'train' && state.train"
      :play="state.train"
      @car="session.trainTapCar"
      @confirm="session.trainConfirm"
      @help="session.trainHelp"
    />

    <croc-view
      v-else-if="state.view === 'croc' && state.croc"
      :play="state.croc"
      @choose="session.crocChoose"
      @hint="session.crocToggleHint"
    />

    <squirrel-view
      v-else-if="state.view === 'squirrel' && state.squirrel"
      :play="state.squirrel"
      :mode="state.mode"
      @digit="session.squirrelTapDigit"
      @del="session.squirrelTapDelete"
      @confirm="session.squirrelTapConfirm"
      @hint="session.squirrelToggleHint"
      @speak="session.squirrelSpeak"
      @mode="session.applySquirrelMode"
    />

    <tenbox-view
      v-else-if="state.view === 'tenbox' && state.tenbox"
      :play="state.tenbox"
      :mode="state.mode"
      @digit="session.tenboxTapDigit"
      @del="session.tenboxTapDelete"
      @confirm="session.tenboxTapConfirm"
      @hint="session.tenboxToggleHint"
      @mode="session.applyTenboxMode"
    />

    <clock-view
      v-else-if="state.view === 'clock' && state.clock"
      :play="state.clock"
      :filter="state.clockFilter"
      @choose="session.clockChoose"
      @hint="session.clockToggleHint"
      @speak="session.clockSpeak"
      @filter="session.applyClockFilter"
    />

    <digital-view
      v-else-if="state.view === 'digital' && state.digital"
      :play="state.digital"
      @choose="session.digitalChoose"
      @hint="session.digitalToggleHint"
    />

    <shop-view
      v-else-if="state.view === 'shop' && state.shop"
      :play="state.shop"
      :filter="state.shopFilter"
      @add-coin="session.shopAddCoin"
      @remove-coin="session.shopRemoveCoinAt"
      @clear="session.shopClearTray"
      @hint="session.shopToggleHint"
      @speak="session.shopSpeak"
      @filter="session.applyShopFilter"
      @confirm="session.shopConfirm"
    />

    <grid-view
      v-else-if="state.view === 'grid' && state.grid"
      :play="state.grid"
      @digit="session.gridTapDigit"
      @del="session.gridTapDelete"
      @confirm="session.gridTapConfirm"
      @hint="session.gridToggleHint"
      @speak="session.gridSpeak"
    />

    <round-complete
      v-else-if="activeRoundComplete"
      :sticker-id="activeRoundComplete.stickerId"
      :unlocked-count="unlockedList.length"
      @again="activeRoundComplete.again()"
      @album="session.openAlbum"
    />

    <parent-settings-view
      v-else-if="state.view === 'settings'"
      :sound-enabled="state.stats.soundEnabled !== false"
      :calm-motion="state.stats.calmMotion === true"
      :adaptive-enabled="state.stats.adaptiveEnabled !== false"
      :daily-limit="state.stats.dailyLimit"
      :today-rounds="state.todayRounds"
      :learning-report="state.learningReport"
      :storage-message="state.storageMessage"
      :reset-confirming="state.resetConfirming"
      :build-version="versions.buildVersion"
      :pending="pending"
      :history="history"
      :updating="updating"
      :show-install="showInstall"
      :install-kind="installKind"
      :install-guide="installGuide"
      :install-busy="installBusy"
      @close="session.closeSettings"
      @sound="session.setSoundEnabled"
      @motion="session.setCalmMotion"
      @adaptive="session.setAdaptiveEnabled"
      @daily-limit="session.setDailyLimit"
      @reset-ask="session.requestReset"
      @reset-cancel="session.cancelReset"
      @reset-confirm="session.confirmReset"
      @update="onUpdate"
      @install="requestInstall"
    />

    <sticker-album
      v-if="state.albumOpen"
      :unlocked="unlockedList"
      :counts="stickerCounts"
      @close="session.closeAlbum"
      @tap="session.playAlbumTap"
    />

    <rest-reminder
      v-if="state.restPrompt && state.stats.dailyLimit"
      :rounds="state.todayRounds"
      :limit="state.stats.dailyLimit"
      @rest="session.dismissRest"
      @unlock="session.unlockRest"
    />
  </div>
</template>

<style scoped>
.shell {
  width: min(28rem, 100%);
  min-height: 100dvh;
  margin: 0 auto;
  padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right))
    max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left));
}

.top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.brand {
  margin: 0;
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  padding: 6px 18px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fff9ef 0%, #f2dec0 100%);
  box-shadow: inset 0 2px 0 #ffffff, 0 3px 0 #b18a61;
  font-size: 1.15rem;
  font-weight: 800;
}

.gear-wrap {
  position: relative;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 8px;
}

.album-trigger {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  padding: 0;
  border: 2.5px solid var(--line);
  border-radius: 50%;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    inset 0 -2px 0 #e5caa3,
    0 4px 0 #9f7952,
    0 6px 12px rgba(59, 42, 26, 0.1);
}

.album-trigger:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2px 0 #9f7952;
}

.star-icon {
  width: 24px;
  height: 24px;
}

.gear {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 50px;
  min-width: 56px;
  padding: 6px 15px 8px 12px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    inset 0 -2px 0 #e5caa3,
    0 4px 0 #9f7952,
    0 6px 12px rgba(59, 42, 26, 0.1);
  font-size: 1.02rem;
  font-weight: 800;
}

.gear:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2px 0 #9f7952;
}

.gear-icon {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
}

@media (max-height: 680px) {
  .shell {
    padding-top: max(6px, env(safe-area-inset-top));
    padding-bottom: max(8px, env(safe-area-inset-bottom));
  }

  .top {
    margin-bottom: 5px;
  }

  .album-trigger {
    width: 42px;
    height: 42px;
  }

  .gear {
    min-height: 42px;
    padding: 4px 12px 6px 10px;
    font-size: 0.94rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .shell {
    width: min(50rem, 96vw);
  }
}
</style>
