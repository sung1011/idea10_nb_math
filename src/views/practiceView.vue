<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import blockHint from '../components/blockHint.vue'
import numberKeypad from '../components/numberKeypad.vue'
import progressLabel from '../components/progressLabel.vue'
import { DEFAULT_RANGE, type Mode, type Problem } from '../logic/makeProblem'

const props = defineProps<{
  problem: Problem
  index: number
  total: number
  input: string
  showHint: boolean
  feedback: string
  locked: boolean
  rangeMax?: number
  mode?: Mode
  hasProgress?: boolean
}>()

const emit = defineEmits<{
  digit: [value: string]
  del: []
  confirm: []
  hint: []
  range: [value: string]
  mode: [value: Mode]
  restartRange: [value: string]
}>()

const presets = [10, 20, 50, 100] as const
const modeChoices: { id: Mode; label: string }[] = [
  { id: 'mix', label: '加减混合' },
  { id: 'add', label: '只练加法' },
  { id: 'sub', label: '只练减法' },
]
const effectiveRange = computed(() => props.rangeMax ?? DEFAULT_RANGE)
const effectiveMode = computed<Mode>(() => props.mode ?? 'mix')
const rangeBadge = computed(() => {
  if (effectiveMode.value === 'add') return `${effectiveRange.value} 以内 · 加`
  if (effectiveMode.value === 'sub') return `${effectiveRange.value} 以内 · 减`
  return `${effectiveRange.value} 以内`
})
const rangeOpen = ref(false)
const rangeDraft = ref(String(effectiveRange.value))

watch(effectiveRange, (val) => {
  rangeDraft.value = String(val)
})

function onHintClick() {
  if (rangeOpen.value) rangeOpen.value = false
  emit('hint')
}

function toggleRange() {
  if (!rangeOpen.value && props.showHint) {
    emit('hint')
  }
  rangeOpen.value = !rangeOpen.value
  if (rangeOpen.value) {
    rangeDraft.value = String(effectiveRange.value)
  }
}

function commitRange() {
  emit('range', rangeDraft.value)
}

function pickPreset(value: number) {
  rangeDraft.value = String(value)
  emit('range', String(value))
}

function pickMode(value: Mode) {
  emit('mode', value)
}

function commitAndClose() {
  emit('range', rangeDraft.value)
  rangeOpen.value = false
}

function restartNow() {
  emit('restartRange', rangeDraft.value)
  rangeOpen.value = false
}
</script>

<template>
  <section class="practice">
    <progress-label :index="index" :total="total" />

    <div class="board" :class="{ shake: feedback === 'wrong' }">
      <p class="eq" aria-live="polite">
        <span class="num">{{ problem.a }}</span>
        <span class="op">{{ problem.op }}</span>
        <span class="num">{{ problem.b }}</span>
        <span class="op">=</span>
        <span class="blank" :class="{ filled: input !== '' }">{{ input || '?' }}</span>
      </p>
      <p v-if="feedback === 'wrong'" class="nudge">再试一次</p>
    </div>

    <div class="tool-row">
      <button type="button" class="hint-btn" @click="onHintClick">
        <svg class="cube-icon" viewBox="0 0 24 24" aria-hidden="true">
          <polygon
            points="12,3 21,8 12,13 3,8"
            fill="#52cfc0"
            stroke="#3b2a1a"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <polygon
            points="3,8 12,13 12,21 3,16"
            fill="#2a9d8f"
            stroke="#3b2a1a"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
          <polygon
            points="12,13 21,8 21,16 12,21"
            fill="#1d7066"
            stroke="#3b2a1a"
            stroke-width="1.8"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ showHint ? '收起积木' : '看积木' }}</span>
      </button>

      <button
        type="button"
        class="hint-btn range-btn"
        :class="{ active: rangeOpen }"
        data-practice-range-toggle
        :aria-expanded="rangeOpen"
        aria-label="算式范围与加减设置"
        @click="toggleRange"
      >
        <svg class="slider-icon" viewBox="0 0 22 22" aria-hidden="true">
          <line x1="3" y1="7" x2="19" y2="7" stroke="#3b2a1a" stroke-width="2.2" stroke-linecap="round" />
          <circle cx="9" cy="7" r="3.4" fill="#f4a261" stroke="#3b2a1a" stroke-width="1.9" />
          <line x1="3" y1="15" x2="19" y2="15" stroke="#3b2a1a" stroke-width="2.2" stroke-linecap="round" />
          <circle cx="14.5" cy="15" r="3.4" fill="#3bb8a8" stroke="#3b2a1a" stroke-width="1.9" />
        </svg>
        <span>{{ rangeBadge }}</span>
      </button>
    </div>

    <div v-if="rangeOpen" class="range-panel" data-practice-range-panel>
      <div class="mode-row" role="group" aria-label="加减法切换">
        <button
          v-for="item in modeChoices"
          :key="item.id"
          type="button"
          class="preset-chip"
          :class="{ on: effectiveMode === item.id }"
          :data-practice-mode="item.id"
          @click="pickMode(item.id)"
        >
          {{ item.label }}
        </button>
      </div>
      <div class="preset-row" role="group" aria-label="快捷算式范围">
        <button
          v-for="item in presets"
          :key="item"
          type="button"
          class="preset-chip"
          :class="{ on: effectiveRange === item }"
          :data-range-preset="item"
          @click="pickPreset(item)"
        >
          {{ item }}
        </button>
      </div>
      <div class="custom-row">
        <label class="range-box">
          <input
            class="range-input"
            type="text"
            inputmode="numeric"
            enterkeyhint="done"
            autocomplete="off"
            aria-label="算式范围"
            data-range-input
            :value="rangeDraft"
            @input="rangeDraft = ($event.target as HTMLInputElement).value"
            @change="commitRange"
            @blur="commitRange"
            @keydown.enter.prevent="commitAndClose"
          />
          <span>以内</span>
        </label>
        <button
          v-if="hasProgress"
          type="button"
          class="mini-action teal"
          data-range-restart
          @click="restartNow"
        >
          换新题
        </button>
        <button type="button" class="mini-action" data-range-close @click="commitAndClose">收起</button>
      </div>
    </div>

    <block-hint v-if="showHint" :problem="problem" />

    <number-keypad
      :confirm-disabled="locked || input === ''"
      @digit="emit('digit', $event)"
      @del="emit('del')"
      @confirm="emit('confirm')"
    />
  </section>
</template>

<style scoped>
.practice {
  display: grid;
  gap: 11px;
}

.board {
  position: relative;
  display: grid;
  gap: 6px;
  padding: 20px 14px 22px;
  border: 2.5px solid var(--line);
  border-radius: 26px;
  background:
    repeating-linear-gradient(
      180deg,
      rgba(205, 160, 108, 0.08) 0px,
      rgba(205, 160, 108, 0.08) 2px,
      transparent 2px,
      transparent 16px
    ),
    linear-gradient(180deg, #fdf1de 0%, #f3dcb8 100%);
  box-shadow: var(--bevel-wood);
}

.nudge {
  margin: 0;
  text-align: center;
  font-size: 0.96rem;
  font-weight: 800;
  color: var(--coral-dark);
}

.eq {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-size: clamp(2.45rem, 11.5vw, 3.5rem);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
}

.op {
  color: #6b4c30;
}

.blank {
  display: inline-grid;
  place-items: center;
  min-width: 1.55em;
  min-height: 1.32em;
  padding: 2px 12px;
  border: 2.5px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #e2be8b 0%, #f1d7b0 100%);
  box-shadow:
    inset 0 3px 6px rgba(59, 42, 26, 0.2),
    0 2px 0 rgba(255, 253, 248, 0.85);
  color: rgba(59, 42, 26, 0.65);
  text-align: center;
}

.blank.filled {
  background: linear-gradient(180deg, #fffdf8 0%, #ffeac4 100%);
  color: var(--ink);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #c9995a;
}

.tool-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 10px;
}

.hint-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 46px;
  padding: 6px 17px 8px 13px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    inset 0 -2px 0 #e5caa3,
    0 3px 0 #9f7952,
    0 5px 10px rgba(59, 42, 26, 0.09);
  font-size: 0.96rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.hint-btn.active {
  background: linear-gradient(180deg, #ffeec9 0%, #f5cf8b 100%);
}

.hint-btn:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 1px 0 #9f7952;
}

.cube-icon,
.slider-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.range-panel {
  display: grid;
  gap: 8px;
  padding: 11px 12px 12px;
  border: 2.5px solid var(--line);
  border-radius: 22px;
  background: linear-gradient(180deg, #fffcf5 0%, #f5e2c3 100%);
  box-shadow: var(--bevel-wood);
}

.mode-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}

.preset-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.preset-chip,
.mini-action {
  min-height: 40px;
  padding: 4px 10px 6px;
  border: 2.3px solid var(--line);
  border-radius: 14px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2.5px 0 #9f7952;
  font-size: 0.95rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.preset-chip:active,
.mini-action:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.6),
    0 1px 0 #9f7952;
}

.preset-chip.on,
.mini-action.teal {
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: var(--bevel-teal);
}

.custom-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.range-box {
  flex: 1;
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 10px;
  border: 2.3px solid var(--line);
  border-radius: 14px;
  background: #fffdf8;
  box-shadow: inset 0 2px 4px rgba(59, 42, 26, 0.1);
  font-weight: 800;
  font-size: 0.94rem;
}

.range-input {
  width: 4.2em;
  min-width: 0;
  min-height: 32px;
  padding: 2px 6px;
  border: 2px solid rgba(59, 42, 26, 0.35);
  border-radius: 10px;
  background: #fff9ef;
  font: inherit;
  font-weight: 800;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.shake {
  animation: shake 0.28s ease;
}

@keyframes shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}

@media (max-height: 680px) {
  .practice {
    gap: 5px;
  }

  .board {
    padding: 8px 10px 10px;
    border-radius: 20px;
  }

  .eq {
    font-size: clamp(1.95rem, 9.2vw, 2.5rem);
  }

  .tool-row {
    gap: 7px;
  }

  .hint-btn {
    min-height: 36px;
    padding: 3px 13px 5px 10px;
    font-size: 0.88rem;
  }

  .range-panel {
    gap: 6px;
    padding: 7px 9px 8px;
    border-radius: 17px;
  }

  .preset-chip,
  .mini-action {
    min-height: 33px;
    padding: 2px 8px 4px;
    border-radius: 11px;
    font-size: 0.88rem;
  }

  .range-box {
    padding: 2px 8px;
    border-radius: 11px;
    font-size: 0.88rem;
  }

  .range-input {
    min-height: 27px;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .practice {
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr);
    align-items: center;
    gap: 12px 22px;
  }

  .practice > :first-child {
    grid-column: 1 / -1;
  }

  .practice > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 4;
    align-self: center;
  }

  .board,
  .tool-row,
  .range-panel,
  .practice > :deep(.hint) {
    grid-column: 1;
  }
}
</style>
