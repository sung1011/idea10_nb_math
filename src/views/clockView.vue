<script setup lang="ts">
import { computed } from 'vue'
import clockStage from '../components/clockStage.vue'
import progressLabel from '../components/progressLabel.vue'
import { currentClockProblem, type ClockPlay } from '../logic/clockMove'
import { clockKey, formatClockChinese, formatClockDigital, type ClockFilter } from '../logic/clockProblem'

const props = defineProps<{
  play: ClockPlay
  filter?: ClockFilter
}>()

const emit = defineEmits<{
  choose: [key: string]
  hint: []
  speak: []
  filter: [value: ClockFilter]
}>()

const filters: { id: ClockFilter; label: string }[] = [
  { id: 'mix', label: '混合' },
  { id: 'whole', label: '整点' },
  { id: 'half', label: '半点' },
]

const effectiveFilter = computed<ClockFilter>(() => props.filter ?? 'mix')
const problem = computed(() => currentClockProblem(props.play))
</script>

<template>
  <section class="clock-view" data-clock-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <clock-stage :play="play" @speak="emit('speak')" />

    <div class="tool-row">
      <button
        type="button"
        class="hint-btn"
        data-clock-hint
        :disabled="play.moving || play.locked || play.settled"
        @click="emit('hint')"
      >
        <svg class="dial-icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#fffdf6" stroke="#3b2a1a" stroke-width="2" />
          <line x1="12" y1="12" x2="12" y2="6.5" stroke="#2a9d8f" stroke-width="2.4" stroke-linecap="round" />
          <line
            x1="12"
            y1="12"
            x2="16.5"
            y2="12"
            stroke="#e76f51"
            stroke-width="2.8"
            stroke-linecap="round"
          />
        </svg>
        <span>{{ play.showHint ? '收起指针提示' : '看指针提示' }}</span>
      </button>

      <button
        type="button"
        class="speak-btn"
        data-clock-speak
        aria-label="朗读小闹钟题目"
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

      <div class="seg-group" role="group" aria-label="小闹钟题型">
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          class="seg-btn"
          :class="{ on: effectiveFilter === item.id }"
          :data-clock-filter="item.id"
          :disabled="play.moving || play.locked"
          @click="emit('filter', item.id)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <div class="choices" data-clock-choices>
      <button
        v-for="choice in problem.choices"
        :key="clockKey(choice)"
        type="button"
        class="choice-card"
        :class="{
          picked: play.pickedKey === clockKey(choice),
          ok: play.motion === 'ring' && play.pickedKey === clockKey(choice),
          wrong: play.motion === 'shake' && play.pickedKey === clockKey(choice),
        }"
        :data-clock-choice="clockKey(choice)"
        :disabled="play.moving || play.locked || play.settled"
        @click="emit('choose', clockKey(choice))"
      >
        <span class="digital">{{ formatClockDigital(choice) }}</span>
        <span class="zh">{{ formatClockChinese(choice) }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.clock-view {
  display: grid;
  gap: 10px;
}

.tool-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.hint-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  padding: 5px 15px 7px 12px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    inset 0 -2px 0 #e5caa3,
    0 3px 0 #9f7952,
    0 5px 10px rgba(59, 42, 26, 0.09);
  font-size: 0.92rem;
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
.dial-icon {
  width: 20px;
  height: 20px;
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

.choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.choice-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 82px;
  padding: 10px 12px 12px;
  border: 2.6px solid var(--line);
  border-radius: 22px;
  background: linear-gradient(180deg, #fffefb 0%, #f7e6cc 100%);
  box-shadow: var(--bevel-paper);
  font-variant-numeric: tabular-nums;
}

.choice-card:active:not(:disabled) {
  transform: translateY(3px);
}

.choice-card.ok {
  background: linear-gradient(180deg, #43c8b7 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: var(--bevel-teal);
}

.choice-card.wrong {
  background: linear-gradient(180deg, #ffcab8 0%, #ef8367 100%);
  color: #fffdf8;
}

.digital {
  font-size: clamp(1.65rem, 6.2vw, 2.05rem);
  font-weight: 900;
  line-height: 1.05;
}

.zh {
  font-size: 1rem;
  font-weight: 800;
  opacity: 0.84;
}

@media (max-height: 680px) {
  .clock-view {
    gap: 6px;
  }

  .hint-btn {
    min-height: 36px;
    font-size: 0.86rem;
  }

  .speak-btn {
    width: 36px;
    height: 36px;
  }

  .seg-btn {
    min-height: 29px;
    padding: 2px 8px;
    font-size: 0.8rem;
  }

  .choices {
    gap: 7px;
  }

  .choice-card {
    min-height: 64px;
    padding: 6px 8px 8px;
    border-radius: 17px;
  }

  .digital {
    font-size: 1.45rem;
  }

  .zh {
    font-size: 0.88rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .clock-view {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    align-items: center;
    gap: 12px 22px;
  }

  .clock-view > :first-child {
    grid-column: 1 / -1;
  }

  .clock-view > :deep(.clock-stage),
  .tool-row {
    grid-column: 1;
  }

  .choices {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
