<script setup lang="ts">
import { computed } from 'vue'
import numberKeypad from '../components/numberKeypad.vue'
import progressLabel from '../components/progressLabel.vue'
import tenboxStage from '../components/tenboxStage.vue'
import type { Mode } from '../logic/makeProblem'
import { currentTenboxProblem, type TenboxPlay } from '../logic/tenboxMove'

const props = defineProps<{
  play: TenboxPlay
  mode?: Mode
}>()

const emit = defineEmits<{
  digit: [value: string]
  del: []
  confirm: []
  hint: []
  mode: [value: Mode]
}>()

const modes: { id: Mode; label: string }[] = [
  { id: 'mix', label: '混合' },
  { id: 'add', label: '凑十加' },
  { id: 'sub', label: '破十减' },
]

const effectiveMode = computed<Mode>(() => props.mode ?? 'mix')
const problem = computed(() => currentTenboxProblem(props.play))
const hintLabel = computed(() => {
  if (props.play.showHint) return '收起拆解'
  return problem.value.op === '+' ? '凑十看看' : '破十看看'
})
</script>

<template>
  <section class="tenbox-view" data-tenbox-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <tenbox-stage :play="play" />

    <div class="tool-row">
      <button
        type="button"
        class="hint-btn"
        data-tenbox-hint
        :disabled="play.moving || play.locked || play.settled"
        @click="emit('hint')"
      >
        <svg class="box-icon" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="4" fill="#f6c453" stroke="#3b2a1a" stroke-width="2" />
          <line x1="3" y1="12" x2="21" y2="12" stroke="#3b2a1a" stroke-width="1.6" />
          <line x1="9" y1="5" x2="9" y2="19" stroke="#3b2a1a" stroke-width="1.6" />
          <line x1="15" y1="5" x2="15" y2="19" stroke="#3b2a1a" stroke-width="1.6" />
        </svg>
        <span>{{ hintLabel }}</span>
      </button>

      <div class="seg-group" role="group" aria-label="凑十箱题型">
        <button
          v-for="item in modes"
          :key="item.id"
          type="button"
          class="seg-btn"
          :class="{ on: effectiveMode === item.id }"
          :data-tenbox-mode="item.id"
          :disabled="play.moving || play.locked"
          @click="emit('mode', item.id)"
        >
          {{ item.label }}
        </button>
      </div>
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
.tenbox-view {
  display: grid;
  gap: 9px;
}

.tool-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.hint-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  padding: 5px 16px 7px 12px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    inset 0 -2px 0 #e5caa3,
    0 3px 0 #9f7952,
    0 5px 10px rgba(59, 42, 26, 0.09);
  font-size: 0.94rem;
  font-weight: 800;
}

.hint-btn:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 1px 0 #9f7952;
}

.hint-btn:disabled {
  opacity: 0.65;
}

.box-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.seg-group {
  display: inline-flex;
  padding: 3px;
  gap: 3px;
  border: 2.3px solid var(--line);
  border-radius: 999px;
  background: rgba(232, 207, 169, 0.65);
  box-shadow: inset 0 2px 3px rgba(59, 42, 26, 0.12);
}

.seg-btn {
  min-height: 36px;
  padding: 3px 10px 4px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  font-size: 0.85rem;
  font-weight: 800;
  color: #5b3f26;
}

.seg-btn.on {
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: 0 2px 0 #185e55;
}

@media (max-height: 680px) {
  .tenbox-view {
    gap: 5px;
  }

  .hint-btn {
    min-height: 35px;
    padding: 3px 13px 4px 10px;
    font-size: 0.86rem;
  }

  .seg-btn {
    min-height: 29px;
    padding: 2px 8px;
    font-size: 0.8rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .tenbox-view {
    grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.9fr);
    align-items: center;
    gap: 12px 22px;
  }

  .tenbox-view > :first-child {
    grid-column: 1 / -1;
  }

  .tenbox-view > :deep(.tenbox-stage),
  .tool-row {
    grid-column: 1;
  }

  .tenbox-view > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
