<script setup lang="ts">
import { computed } from 'vue'
import clockStage from '../components/clockStage.vue'
import progressLabel from '../components/progressLabel.vue'
import { currentClockProblem, type ClockPlay } from '../logic/clockMove'
import { clockKey, formatClockChinese, formatClockDigital } from '../logic/clockProblem'

const props = defineProps<{
  play: ClockPlay
}>()

const emit = defineEmits<{
  choose: [key: string]
  hint: []
}>()

const problem = computed(() => currentClockProblem(props.play))
</script>

<template>
  <section class="clock-view" data-clock-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <clock-stage :play="play" />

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
        <line x1="12" y1="12" x2="16.5" y2="12" stroke="#e76f51" stroke-width="2.8" stroke-linecap="round" />
      </svg>
      <span>{{ play.showHint ? '收起指针提示' : '看指针提示' }}</span>
    </button>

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

.dial-icon {
  width: 20px;
  height: 20px;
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
    font-size: 0.88rem;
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
  .hint-btn {
    grid-column: 1;
  }

  .choices {
    grid-column: 2;
    grid-row: 2 / span 2;
    align-self: center;
  }
}
</style>
