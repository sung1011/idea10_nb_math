<script setup lang="ts">
import numberKeypad from '../components/numberKeypad.vue'
import progressLabel from '../components/progressLabel.vue'
import squirrelStage from '../components/squirrelStage.vue'
import type { SquirrelPlay } from '../logic/squirrelMove'

defineProps<{
  play: SquirrelPlay
}>()

const emit = defineEmits<{
  digit: [value: string]
  del: []
  confirm: []
  hint: []
  speak: []
}>()
</script>

<template>
  <section class="squirrel-view" data-squirrel-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <squirrel-stage :play="play" @speak="emit('speak')" />

    <button
      type="button"
      class="hint-btn"
      data-squirrel-hint
      :disabled="play.moving || play.locked || play.settled"
      @click="emit('hint')"
    >
      <svg class="paw-icon" viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="12" cy="15.8" rx="5.6" ry="4.5" fill="#d9833b" stroke="#3b2a1a" stroke-width="1.8" />
        <circle cx="5.8" cy="9.4" r="2.3" fill="#d9833b" stroke="#3b2a1a" stroke-width="1.7" />
        <circle cx="10" cy="6.8" r="2.3" fill="#d9833b" stroke="#3b2a1a" stroke-width="1.7" />
        <circle cx="14.4" cy="6.8" r="2.3" fill="#d9833b" stroke="#3b2a1a" stroke-width="1.7" />
        <circle cx="18.4" cy="9.5" r="2.3" fill="#d9833b" stroke="#3b2a1a" stroke-width="1.7" />
      </svg>
      <span>{{ play.showHint ? '收起脚印' : '看第一步' }}</span>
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
.squirrel-view {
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

.paw-icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

@media (max-height: 680px) {
  .squirrel-view {
    gap: 5px;
  }

  .hint-btn {
    min-height: 35px;
    padding: 3px 14px 4px 10px;
    font-size: 0.88rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .squirrel-view {
    grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.9fr);
    align-items: center;
    gap: 12px 22px;
  }

  .squirrel-view > :first-child {
    grid-column: 1 / -1;
  }

  .squirrel-view > :deep(.squirrel-stage),
  .hint-btn {
    grid-column: 1;
  }

  .squirrel-view > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
