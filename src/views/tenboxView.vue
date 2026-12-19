<script setup lang="ts">
import { computed } from 'vue'
import numberKeypad from '../components/numberKeypad.vue'
import progressLabel from '../components/progressLabel.vue'
import tenboxStage from '../components/tenboxStage.vue'
import { currentTenboxProblem, type TenboxPlay } from '../logic/tenboxMove'

const props = defineProps<{
  play: TenboxPlay
}>()

const emit = defineEmits<{
  digit: [value: string]
  del: []
  confirm: []
  hint: []
}>()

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

@media (max-height: 680px) {
  .tenbox-view {
    gap: 5px;
  }

  .hint-btn {
    min-height: 35px;
    padding: 3px 14px 4px 10px;
    font-size: 0.88rem;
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
  .hint-btn {
    grid-column: 1;
  }

  .tenbox-view > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
