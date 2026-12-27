<script setup lang="ts">
import { computed } from 'vue'
import { currentGridProblem, type GridPlay } from '../logic/gridMove'
import { crossValueFor, type GridSlot } from '../logic/gridProblem'

const props = defineProps<{
  play: GridPlay
}>()

const problem = computed(() => currentGridProblem(props.play))
const cheered = computed(() => props.play.motion === 'cheer')

function crossCellDisplay(slot: GridSlot): string {
  const p = problem.value
  if (p.kind !== 'cross') return ''
  if (p.missing === slot) {
    return cheered.value ? String(p.answer) : props.play.input || '?'
  }
  return String(crossValueFor(p.center, slot))
}

const stepLabel = computed(() => {
  const p = problem.value
  if (p.kind !== 'seq') return ''
  return p.step > 0 ? `+${p.step}` : `${p.step}`
})
</script>

<template>
  <div
    class="grid-stage"
    data-grid
    :data-kind="problem.kind"
    :data-motion="play.motion"
    :class="{ shake: play.motion === 'shake', cheer: cheered }"
  >
    <!-- 类型 A：百数表十字挖空 -->
    <div v-if="problem.kind === 'cross'" class="cross-wrap" data-grid-cross>
      <div class="cross-board">
        <div class="corner" aria-hidden="true" />
        <div
          class="tile"
          :class="{
            missing: problem.missing === 'top',
            filled: problem.missing === 'top' && play.input !== '',
            cheer: problem.missing === 'top' && cheered,
          }"
          data-cross-slot="top"
        >
          <span v-if="play.showHint" class="dir-hint top" data-grid-hint-badge>↑ −10</span>
          <span>{{ crossCellDisplay('top') }}</span>
        </div>
        <div class="corner" aria-hidden="true" />

        <div
          class="tile"
          :class="{
            missing: problem.missing === 'left',
            filled: problem.missing === 'left' && play.input !== '',
            cheer: problem.missing === 'left' && cheered,
          }"
          data-cross-slot="left"
        >
          <span v-if="play.showHint" class="dir-hint left" data-grid-hint-badge>← −1</span>
          <span>{{ crossCellDisplay('left') }}</span>
        </div>
        <div
          class="tile center"
          :class="{
            missing: problem.missing === 'center',
            filled: problem.missing === 'center' && play.input !== '',
            cheer: problem.missing === 'center' && cheered,
          }"
          data-cross-slot="center"
        >
          <span>{{ crossCellDisplay('center') }}</span>
        </div>
        <div
          class="tile"
          :class="{
            missing: problem.missing === 'right',
            filled: problem.missing === 'right' && play.input !== '',
            cheer: problem.missing === 'right' && cheered,
          }"
          data-cross-slot="right"
        >
          <span v-if="play.showHint" class="dir-hint right" data-grid-hint-badge>+1 →</span>
          <span>{{ crossCellDisplay('right') }}</span>
        </div>

        <div class="corner" aria-hidden="true" />
        <div
          class="tile"
          :class="{
            missing: problem.missing === 'bottom',
            filled: problem.missing === 'bottom' && play.input !== '',
            cheer: problem.missing === 'bottom' && cheered,
          }"
          data-cross-slot="bottom"
        >
          <span v-if="play.showHint" class="dir-hint bottom" data-grid-hint-badge>↓ +10</span>
          <span>{{ crossCellDisplay('bottom') }}</span>
        </div>
        <div class="corner" aria-hidden="true" />
      </div>
    </div>

    <!-- 类型 B：5 格数列找规律 -->
    <div v-else class="seq-wrap" data-grid-seq>
      <div v-if="play.showHint" class="seq-rule" data-grid-hint-badge>
        <span>每一步 {{ stepLabel }}</span>
      </div>
      <div class="seq-row">
        <div
          v-for="(val, idx) in problem.values"
          :key="`seq-${idx}`"
          class="tile seq-tile"
          :class="{
            missing: idx === problem.missingIndex,
            filled: idx === problem.missingIndex && play.input !== '',
            cheer: idx === problem.missingIndex && cheered,
          }"
          :data-seq-index="idx"
        >
          <span>
            {{ idx === problem.missingIndex ? (cheered ? problem.answer : play.input || '?') : val }}
          </span>
        </div>
      </div>
    </div>

    <!-- 零文字对错徽章 -->
    <div v-if="cheered" class="badge ok" data-grid-feedback="correct" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="21" fill="#2a9d8f" stroke="#3b2a1a" stroke-width="3" />
        <path
          d="M14 24.5 L21 31.5 L34.5 17.5"
          fill="none"
          stroke="#fffdf8"
          stroke-width="4.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>
    <div
      v-else-if="play.motion === 'shake'"
      class="badge retry"
      data-grid-feedback="wrong"
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="21" fill="#f4a261" stroke="#3b2a1a" stroke-width="3" />
        <path
          d="M31 18 A10 10 0 1 0 33 28"
          fill="none"
          stroke="#fffdf8"
          stroke-width="4"
          stroke-linecap="round"
        />
        <path
          d="M27 14 L33 18 L28 23"
          fill="none"
          stroke="#fffdf8"
          stroke-width="3.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.grid-stage {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 220px;
  padding: 16px 12px 16px;
  border: 2.6px solid var(--line);
  border-radius: 26px;
  background:
    repeating-linear-gradient(
      180deg,
      rgba(205, 160, 108, 0.08) 0px,
      rgba(205, 160, 108, 0.08) 2px,
      transparent 2px,
      transparent 16px
    ),
    linear-gradient(180deg, #fdf2df 0%, #f1d7ae 100%);
  box-shadow: var(--bevel-wood);
}

.cross-board {
  display: grid;
  grid-template-columns: repeat(3, 74px);
  grid-template-rows: repeat(3, 62px);
  gap: 8px;
}

.corner {
  border-radius: 14px;
  border: 2px dashed rgba(59, 42, 26, 0.14);
  background: rgba(255, 250, 240, 0.25);
}

.tile {
  position: relative;
  display: grid;
  place-items: center;
  border: 2.6px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #fffefb 0%, #f8e8cc 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3.5px 0 #a98055;
  font-size: 1.75rem;
  font-weight: 900;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.tile.center {
  background: linear-gradient(180deg, #fff6d1 0%, #f7d27a 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.8),
    0 3.5px 0 #a87b2d;
}

.tile.missing {
  background: linear-gradient(180deg, #e2be8b 0%, #f1d7b0 100%);
  box-shadow:
    inset 0 3px 6px rgba(59, 42, 26, 0.22),
    0 2px 0 rgba(255, 253, 248, 0.85);
  color: rgba(59, 42, 26, 0.65);
}

.tile.missing.filled {
  background: linear-gradient(180deg, #fffdf8 0%, #ffeac4 100%);
  color: var(--ink);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3.5px 0 #c9995a;
}

.tile.missing.cheer {
  background: linear-gradient(180deg, #63d7c7 0%, #2a9d8f 100%);
  color: #fffdf8;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.5),
    0 3.5px 0 #19685e;
}

.dir-hint {
  position: absolute;
  padding: 1px 6px;
  border: 1.6px solid var(--line);
  border-radius: 999px;
  background: #dff8f2;
  color: #14594f;
  font-size: 0.66rem;
  font-weight: 900;
  white-space: nowrap;
}

.dir-hint.top {
  top: -10px;
}

.dir-hint.bottom {
  bottom: -10px;
}

.dir-hint.left {
  top: -10px;
  left: -4px;
}

.dir-hint.right {
  top: -10px;
  right: -4px;
}

.seq-wrap {
  width: 100%;
  display: grid;
  justify-items: center;
  gap: 12px;
}

.seq-rule {
  padding: 4px 14px 5px;
  border: 2.2px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #dff8f2 0%, #b5eae0 100%);
  font-size: 0.96rem;
  font-weight: 900;
  color: #14594f;
  font-variant-numeric: tabular-nums;
}

.seq-row {
  width: 100%;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 7px;
}

.seq-tile {
  min-height: 68px;
  font-size: clamp(1.38rem, 5.4vw, 1.75rem);
}

.badge {
  position: absolute;
  top: 8px;
  right: 10px;
  width: 40px;
  height: 40px;
  pointer-events: none;
  filter: drop-shadow(0 3px 0 rgba(59, 42, 26, 0.28));
}

.shake {
  animation: grid-shake 0.32s ease;
}

@keyframes grid-shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}

@media (max-height: 680px) {
  .grid-stage {
    min-height: 174px;
    padding: 10px 8px;
    border-radius: 20px;
  }

  .cross-board {
    grid-template-columns: repeat(3, 62px);
    grid-template-rows: repeat(3, 50px);
    gap: 6px;
  }

  .tile {
    border-radius: 14px;
    font-size: 1.45rem;
  }

  .seq-tile {
    min-height: 56px;
  }
}
</style>
