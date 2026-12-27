<script setup lang="ts">
import { computed } from 'vue'
import digitalStage from '../components/digitalStage.vue'
import progressLabel from '../components/progressLabel.vue'
import { currentDigitalProblem, type DigitalPlay } from '../logic/digitalMove'
import { digitalKey, formatDigitalChinese, formatDigitalSub, type DigitalTime } from '../logic/digitalProblem'

const props = defineProps<{
  play: DigitalPlay
}>()

const emit = defineEmits<{
  choose: [key: string]
  hint: []
}>()

const problem = computed(() => currentDigitalProblem(props.play))

function miniHourAngle(t: DigitalTime): number {
  return (t.hour % 12) * 30 + t.minute * 0.5
}

function miniMinuteAngle(t: DigitalTime): number {
  return t.minute * 6
}
</script>

<template>
  <section class="digital-view" data-digital-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <digital-stage :play="play" />

    <button
      type="button"
      class="hint-btn"
      data-digital-hint
      :disabled="play.moving || play.locked || play.settled"
      @click="emit('hint')"
    >
      <svg class="hint-icon" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2.5" y="5" width="19" height="14" rx="4" fill="#26403a" stroke="#3b2a1a" stroke-width="2" />
        <circle cx="9.2" cy="12" r="2.2" fill="#e76f51" />
        <circle cx="14.8" cy="12" r="2.2" fill="#2a9d8f" />
      </svg>
      <span>{{ play.showHint ? '收起时分提示' : '看时分提示' }}</span>
    </button>

    <div class="choices" data-digital-choices>
      <button
        v-for="choice in problem.choices"
        :key="digitalKey(choice)"
        type="button"
        class="choice-card"
        :class="{
          picked: play.pickedKey === digitalKey(choice),
          ok: play.motion === 'beep' && play.pickedKey === digitalKey(choice),
          wrong: play.motion === 'shake' && play.pickedKey === digitalKey(choice),
        }"
        :data-digital-choice="digitalKey(choice)"
        :disabled="play.moving || play.locked || play.settled"
        @click="emit('choose', digitalKey(choice))"
      >
        <svg class="mini-dial" viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="17.5" fill="#fffdf6" stroke="#3b2a1a" stroke-width="2.4" />
          <line x1="20" y1="5.2" x2="20" y2="7.8" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
          <line
            x1="34.8"
            y1="20"
            x2="32.2"
            y2="20"
            stroke="#3b2a1a"
            stroke-width="2"
            stroke-linecap="round"
          />
          <line
            x1="20"
            y1="34.8"
            x2="20"
            y2="32.2"
            stroke="#3b2a1a"
            stroke-width="2"
            stroke-linecap="round"
          />
          <line x1="5.2" y1="20" x2="7.8" y2="20" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
          <g :transform="`rotate(${miniMinuteAngle(choice)} 20 20)`">
            <line
              x1="20"
              y1="21.5"
              x2="20"
              y2="8.8"
              stroke="#2a9d8f"
              stroke-width="2.4"
              stroke-linecap="round"
            />
          </g>
          <g :transform="`rotate(${miniHourAngle(choice)} 20 20)`">
            <line
              x1="20"
              y1="21"
              x2="20"
              y2="12.2"
              stroke="#e76f51"
              stroke-width="3.2"
              stroke-linecap="round"
            />
          </g>
          <circle cx="20" cy="20" r="2.2" fill="#f6c453" stroke="#3b2a1a" stroke-width="1.2" />
        </svg>
        <span class="label-box">
          <span class="zh">{{ formatDigitalChinese(choice) }}</span>
          <span v-if="formatDigitalSub(choice)" class="sub">{{ formatDigitalSub(choice) }}</span>
        </span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.digital-view {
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

.hint-icon {
  width: 22px;
  height: 22px;
}

.choices {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.choice-card {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 82px;
  padding: 10px 10px 12px;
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

.mini-dial {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
}

.label-box {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1px;
  text-align: left;
}

.zh {
  font-size: clamp(1.18rem, 4.8vw, 1.42rem);
  font-weight: 900;
  line-height: 1.15;
  white-space: nowrap;
}

.sub {
  font-size: 0.82rem;
  font-weight: 800;
  opacity: 0.78;
}

@media (max-height: 680px) {
  .digital-view {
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
    min-height: 66px;
    padding: 6px 8px 8px;
    border-radius: 17px;
    gap: 7px;
  }

  .mini-dial {
    width: 32px;
    height: 32px;
  }

  .zh {
    font-size: 1.08rem;
  }

  .sub {
    font-size: 0.76rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .digital-view {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
    align-items: center;
    gap: 12px 22px;
  }

  .digital-view > :first-child {
    grid-column: 1 / -1;
  }

  .digital-view > :deep(.digital-stage),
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
