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
  speak: []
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

    <div class="tool-row">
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
          <rect
            x="13"
            y="13"
            width="7"
            height="7"
            rx="2"
            fill="#f4a261"
            stroke="#3b2a1a"
            stroke-width="1.8"
          />
        </svg>
        <span>{{ hintLabel }}</span>
      </button>

      <button
        type="button"
        class="speak-btn"
        data-grid-speak
        aria-label="朗读百数表题目"
        @click="emit('speak')"
      >
        <svg class="speak-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 9.5h4l5-4.5v14l-5-4.5H4z"
            fill="#f4a261"
            stroke="#3b2a1a"
            stroke-width="2"
            stroke-linejoin="round"
          />
          <path
            d="M16.5 8.5a4.5 4.5 0 0 1 0 7M19 6a8 8 0 0 1 0 12"
            fill="none"
            stroke="#3b2a1a"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>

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

.tool-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.hint-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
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

.hint-btn:active:not(:disabled),
.speak-btn:active {
  transform: translateY(2px);
}

.speak-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 2.5px solid var(--line);
  border-radius: 50%;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #9f7952;
}

.speak-icon,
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

  .speak-btn {
    width: 35px;
    height: 35px;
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
  .tool-row {
    grid-column: 1;
  }

  .grid-view > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
