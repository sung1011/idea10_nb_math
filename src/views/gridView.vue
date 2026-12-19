<script setup lang="ts">
import { computed } from 'vue'
import gridStage from '../components/gridStage.vue'
import numberKeypad from '../components/numberKeypad.vue'
import progressLabel from '../components/progressLabel.vue'
import { currentGridProblem, type GridPlay } from '../logic/gridMove'

const props = defineProps<{
  play: GridPlay
}>()

const emit = defineEmits<{
  digit: [value: string]
  del: []
  confirm: []
  hint: []
}>()

const problem = computed(() => currentGridProblem(props.play))
const hintLabel = computed(() => {
  if (props.play.showHint) return '收起提示'
  return problem.value.kind === 'cross' ? '看上下左右规律' : '看数列步长'
})
</script>

<template>
  <section class="grid-view" data-grid-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <grid-stage :play="play" />

    <button
      type="button"
      class="hint-btn"
      data-grid-hint
      :disabled="play.moving || play.locked || play.settled"
      @click="emit('hint')"
    >
      <svg class="puzzle-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4" y="4" width="7" height="7" rx="2" fill="#f6c453" stroke="#3b2a1a" stroke-width="1.8" />
        <rect x="13" y="4" width="7" height="7" rx="2" fill="#52cfc0" stroke="#3b2a1a" stroke-width="1.8" />
        <rect x="4" y="13" width="7" height="7" rx="2" fill="#52cfc0" stroke="#3b2a1a" stroke-width="1.8" />
        <rect x="13" y="13" width="7" height="7" rx="2" fill="#f4a261" stroke="#3b2a1a" stroke-width="1.8" />
      </svg>
      <span>{{ hintLabel }}</span>
    </button>

    <number-keypad
      :confirm-disabled="play.locked || play.moving || play.input === ''"
      @digit="emit('digit', $event)"
      @del="emit('del')"
      @confirm="emit('confirm')"
    />
  </section>
</template>

<style scoped>
.grid-view {
  display: grid;
  gap: 9px;
}

.hint-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  justify-self: center;
  min-height: 44px;
  padding: 5px 18px 7px 13px;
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
}

.hint-btn:active:not(:disabled) {
  transform: translateY(2px);
}

.puzzle-icon {
  width: 20px;
  height: 20px;
}

@media (max-height: 680px) {
  .grid-view {
    gap: 5px;
  }

  .hint-btn {
    min-height: 35px;
    padding: 3px 14px 4px 10px;
    font-size: 0.88rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .grid-view {
    grid-template-columns: minmax(0, 1.18fr) minmax(0, 0.92fr);
    align-items: center;
    gap: 12px 22px;
  }

  .grid-view > :first-child {
    grid-column: 1 / -1;
  }

  .grid-view > :deep(.grid-stage),
  .hint-btn {
    grid-column: 1;
  }

  .grid-view > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
