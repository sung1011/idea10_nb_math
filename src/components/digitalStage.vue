<script setup lang="ts">
import { computed } from 'vue'
import { currentDigitalProblem, type DigitalPlay } from '../logic/digitalMove'
import { formatDigitalHour, formatDigitalMinute } from '../logic/digitalProblem'

const props = defineProps<{
  play: DigitalPlay
}>()

const problem = computed(() => currentDigitalProblem(props.play))
const hourText = computed(() => formatDigitalHour(problem.value.target))
const minuteText = computed(() => formatDigitalMinute(problem.value.target))
</script>

<template>
  <div
    class="digital-stage"
    data-digital
    :data-motion="play.motion"
    :data-hour="problem.target.hour"
    :data-minute="problem.target.minute"
  >
    <!-- 实木圆角桌面电子钟主体 -->
    <div
      class="wood-clock"
      :class="{ beep: play.motion === 'beep', shake: play.motion === 'shake' }"
      role="img"
      :aria-label="`电子表显示 ${hourText} 冒号 ${minuteText}`"
    >
      <!-- 顶部三枚彩色装饰木钮 -->
      <div class="top-buttons" aria-hidden="true">
        <span class="btn-knob coral" />
        <span class="btn-knob gold" />
        <span class="btn-knob teal" />
      </div>

      <!-- 护眼墨绿嵌入式液晶屏 -->
      <div class="lcd-bezel">
        <div class="lcd-screen" :class="{ hinted: play.showHint }">
          <span class="digits hour" data-digital-hour>{{ hourText }}</span>
          <span class="colon" aria-hidden="true">:</span>
          <span class="digits minute" data-digital-minute>{{ minuteText }}</span>
        </div>

        <!-- 屏幕内小角标（开提示时亮出“时 / 分”色标，不泄题） -->
        <div v-if="play.showHint" class="lcd-tags" data-digital-tags>
          <span class="tag hour">左边 · 几点（时）</span>
          <span class="tag min">右边 · 几分（分）</span>
        </div>
      </div>

      <!-- 底部木脚垫 -->
      <div class="feet" aria-hidden="true">
        <span class="foot" />
        <span class="foot" />
      </div>
    </div>

    <!-- 时分读法图例（点「看时分提示」才展开，绝不泄露当前答案） -->
    <div v-if="play.showHint" class="legend" data-digital-legend>
      <span class="leg">:00 整点</span>
      <span class="leg">:30 半点</span>
      <span class="leg">:05 零5分</span>
    </div>

    <!-- 零文字对错徽章 -->
    <div
      v-if="play.motion === 'beep'"
      class="badge ok"
      data-digital-feedback="correct"
      aria-hidden="true"
    >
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
      data-digital-feedback="wrong"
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
.digital-stage {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: 18px 14px 16px;
  border: 2.6px solid var(--line);
  border-radius: 26px;
  background: linear-gradient(180deg, #fffaf0 0%, #f3dcb8 100%);
  box-shadow: var(--bevel-wood);
}

.wood-clock {
  position: relative;
  width: min(100%, 304px);
  padding: 14px 14px 16px;
  border: 3px solid var(--line);
  border-radius: 26px;
  background: linear-gradient(180deg, #e5ad68 0%, #c8863d 100%);
  box-shadow:
    inset 0 3px 0 rgba(255, 245, 224, 0.55),
    inset 0 -4px 0 rgba(120, 68, 22, 0.45),
    0 5px 0 #8a5624,
    0 8px 14px rgba(59, 42, 26, 0.16);
}

.wood-clock.beep {
  animation: digital-hop 0.46s ease infinite;
}

.wood-clock.shake {
  animation: digital-shake 0.34s ease;
}

.top-buttons {
  position: absolute;
  top: -11px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 14px;
}

.btn-knob {
  width: 28px;
  height: 11px;
  border: 2.4px solid var(--line);
  border-bottom: none;
  border-radius: 9px 9px 0 0;
}

.btn-knob.coral {
  background: #e76f51;
}

.btn-knob.gold {
  width: 44px;
  background: #f6c453;
}

.btn-knob.teal {
  background: #2a9d8f;
}

.lcd-bezel {
  display: grid;
  gap: 8px;
  padding: 10px;
  border: 2.6px solid var(--line);
  border-radius: 18px;
  background: #3b2a1a;
  box-shadow: inset 0 3px 6px rgba(0, 0, 0, 0.35);
}

.lcd-screen {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: 98px;
  padding: 8px 10px;
  border-radius: 12px;
  background: linear-gradient(180deg, #213732 0%, #2a453f 100%);
  box-shadow:
    inset 0 3px 8px rgba(0, 0, 0, 0.45),
    inset 0 -2px 0 rgba(255, 255, 255, 0.08);
  font-family: ui-monospace, 'SFMono-Regular', Menlo, Monaco, Consolas, monospace;
  font-variant-numeric: tabular-nums;
}

.digits {
  font-size: clamp(2.85rem, 12vw, 3.6rem);
  font-weight: 900;
  line-height: 1;
  letter-spacing: 0.04em;
  color: #f6f4d8;
  text-shadow: 0 2px 10px rgba(246, 244, 216, 0.25);
  transition: color 0.18s ease, background-color 0.18s ease;
  padding: 4px 6px;
  border-radius: 10px;
}

.lcd-screen.hinted .digits.hour {
  color: #ffb199;
  background: rgba(231, 111, 81, 0.22);
}

.lcd-screen.hinted .digits.minute {
  color: #84efe0;
  background: rgba(42, 157, 143, 0.24);
}

.colon {
  font-size: clamp(2.5rem, 10vw, 3.2rem);
  font-weight: 900;
  line-height: 1;
  color: #f6c453;
  transform: translateY(-3px);
  animation: colon-blink 1.4s ease-in-out infinite;
}

.lcd-tags {
  display: flex;
  justify-content: space-between;
  gap: 6px;
}

.tag {
  flex: 1;
  text-align: center;
  padding: 2px 6px 3px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 800;
}

.tag.hour {
  background: rgba(231, 111, 81, 0.28);
  color: #ffd7c9;
}

.tag.min {
  background: rgba(42, 157, 143, 0.3);
  color: #c2faf2;
}

.feet {
  position: absolute;
  left: 24px;
  right: 24px;
  bottom: -10px;
  display: flex;
  justify-content: space-between;
}

.foot {
  width: 32px;
  height: 10px;
  border: 2.4px solid var(--line);
  border-top: none;
  border-radius: 0 0 10px 10px;
  background: #8a5624;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 7px;
  margin-top: 4px;
}

.leg {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px 4px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #fffdf8;
  font-size: 0.84rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.badge {
  position: absolute;
  top: 10px;
  right: 12px;
  width: 44px;
  height: 44px;
  pointer-events: none;
  filter: drop-shadow(0 3px 0 rgba(59, 42, 26, 0.28));
}

@keyframes colon-blink {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.45;
  }
}

@keyframes digital-hop {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}

@keyframes digital-shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .colon,
  .wood-clock.beep,
  .wood-clock.shake {
    animation: none;
  }
}

@media (max-height: 680px) {
  .digital-stage {
    padding: 13px 10px 11px;
    border-radius: 20px;
    gap: 6px;
  }

  .wood-clock {
    padding: 10px 10px 12px;
    border-radius: 20px;
  }

  .lcd-screen {
    min-height: 76px;
  }

  .digits {
    font-size: 2.55rem;
  }

  .leg {
    font-size: 0.76rem;
    padding: 2px 8px;
  }
}
</style>
