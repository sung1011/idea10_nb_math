<script setup lang="ts">
import { computed } from 'vue'
import numberKeypad from '../components/numberKeypad.vue'
import progressLabel from '../components/progressLabel.vue'
import squirrelStage from '../components/squirrelStage.vue'
import type { Mode } from '../logic/makeProblem'
import type { SquirrelPlay } from '../logic/squirrelMove'

const props = defineProps<{
  play: SquirrelPlay
  mode?: Mode
}>()

const emit = defineEmits<{
  digit: [value: string]
  del: []
  confirm: []
  hint: []
  speak: []
  mode: [value: Mode]
}>()

const modes: { id: Mode; label: string }[] = [
  { id: 'mix', label: '混合' },
  { id: 'add', label: '连加' },
  { id: 'sub', label: '连减' },
]
const effectiveMode = computed<Mode>(() => props.mode ?? 'mix')
</script>

<template>
  <section class="squirrel-view" data-squirrel-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <squirrel-stage :play="play" @speak="emit('speak')" />

    <div class="tool-row">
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

      <div class="seg-group" role="group" aria-label="小松鼠题型">
        <button
          v-for="item in modes"
          :key="item.id"
          type="button"
          class="seg-btn"
          :class="{ on: effectiveMode === item.id }"
          :data-squirrel-mode="item.id"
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
.squirrel-view {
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

.paw-icon {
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
  .squirrel-view {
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
  .squirrel-view {
    grid-template-columns: minmax(0, 1.22fr) minmax(0, 0.9fr);
    align-items: center;
    gap: 12px 22px;
  }

  .squirrel-view > :first-child {
    grid-column: 1 / -1;
  }

  .squirrel-view > :deep(.squirrel-stage),
  .tool-row {
    grid-column: 1;
  }

  .squirrel-view > :deep(.keypad) {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
