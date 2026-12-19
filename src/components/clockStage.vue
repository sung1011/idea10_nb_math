<script setup lang="ts">
import { computed } from 'vue'
import { currentClockProblem, type ClockPlay } from '../logic/clockMove'

const props = defineProps<{
  play: ClockPlay
}>()

const emit = defineEmits<{
  speak: []
}>()

const problem = computed(() => currentClockProblem(props.play))
const hourAngle = computed(() => {
  const h = problem.value.target.hour % 12
  return h * 30 + (problem.value.target.minute === 30 ? 15 : 0)
})
const minuteAngle = computed(() => (problem.value.target.minute === 30 ? 180 : 0))

const hourMarks = Array.from({ length: 12 }, (_, idx) => {
  const num = idx + 1
  const rad = ((num * 30 - 90) * Math.PI) / 180
  return {
    num,
    x: 110 + Math.cos(rad) * 57,
    y: 122 + Math.sin(rad) * 57,
    tx1: 110 + Math.cos(rad) * 69,
    ty1: 122 + Math.sin(rad) * 69,
    tx2: 110 + Math.cos(rad) * 75,
    ty2: 122 + Math.sin(rad) * 75,
  }
})
</script>

<template>
  <div
    class="clock-stage"
    data-clock
    :data-motion="play.motion"
    :data-hour="problem.target.hour"
    :data-minute="problem.target.minute"
  >
    <svg
      class="clock-svg"
      :class="{ ring: play.motion === 'ring', shake: play.motion === 'shake' }"
      viewBox="0 0 220 222"
      role="button"
      tabindex="0"
      aria-label="木头小闹钟表盘，点按朗读提示"
      @click="emit('speak')"
      @keydown.enter.prevent="emit('speak')"
      @keydown.space.prevent="emit('speak')"
    >
      <!-- 闹钟小脚丫 -->
      <path d="M64 188 L48 210" stroke="#8a5a2b" stroke-width="11" stroke-linecap="round" />
      <path d="M64 188 L48 210" stroke="#3b2a1a" stroke-width="2.6" stroke-linecap="round" />
      <path d="M156 188 L172 210" stroke="#8a5a2b" stroke-width="11" stroke-linecap="round" />
      <path d="M156 188 L172 210" stroke="#3b2a1a" stroke-width="2.6" stroke-linecap="round" />

      <!-- 顶部双铜铃与小锤 -->
      <g class="bells">
        <line x1="68" y1="62" x2="54" y2="46" stroke="#3b2a1a" stroke-width="4" stroke-linecap="round" />
        <line x1="152" y1="62" x2="166" y2="46" stroke="#3b2a1a" stroke-width="4" stroke-linecap="round" />
        <path
          d="M32 62 A28 28 0 0 1 78 30 Z"
          fill="#f6c453"
          stroke="#3b2a1a"
          stroke-width="3.2"
          stroke-linejoin="round"
        />
        <path
          d="M188 62 A28 28 0 0 0 142 30 Z"
          fill="#f6c453"
          stroke="#3b2a1a"
          stroke-width="3.2"
          stroke-linejoin="round"
        />
        <line x1="110" y1="26" x2="110" y2="42" stroke="#3b2a1a" stroke-width="4" stroke-linecap="round" />
        <circle cx="110" cy="21" r="7.5" fill="#e76f51" stroke="#3b2a1a" stroke-width="2.8" />
      </g>

      <!-- 外层实木表壳 -->
      <circle cx="110" cy="122" r="84" fill="#d99a54" stroke="#3b2a1a" stroke-width="3.6" />
      <circle cx="110" cy="122" r="76" fill="#fffdf6" stroke="#3b2a1a" stroke-width="2.6" />

      <!-- 指针提示高亮：点「看指针」时点亮 12/6 提示圈（不泄题） -->
      <g v-if="play.showHint" data-clock-hint-ring>
        <circle cx="110" cy="65" r="13" fill="rgba(42, 157, 143, 0.2)" stroke="#2a9d8f" stroke-width="2" stroke-dasharray="3 2" />
        <circle cx="110" cy="179" r="13" fill="rgba(42, 157, 143, 0.2)" stroke="#2a9d8f" stroke-width="2" stroke-dasharray="3 2" />
      </g>

      <!-- 12 刻度与数字 -->
      <g v-for="mark in hourMarks" :key="mark.num">
        <line
          :x1="mark.tx1"
          :y1="mark.ty1"
          :x2="mark.tx2"
          :y2="mark.ty2"
          :stroke="mark.num % 3 === 0 ? '#3b2a1a' : '#9c7853'"
          :stroke-width="mark.num % 3 === 0 ? 3.2 : 2"
          stroke-linecap="round"
        />
        <text
          :x="mark.x"
          :y="mark.y + 5.5"
          text-anchor="middle"
          class="dial-num"
          :class="{ major: mark.num % 3 === 0 }"
        >
          {{ mark.num }}
        </text>
      </g>

      <!-- 长分针（翡翠青绿，留出数字间距不遮字） -->
      <g :transform="`rotate(${minuteAngle} 110 122)`">
        <line
          x1="110"
          y1="130"
          x2="110"
          y2="78"
          stroke="#2a9d8f"
          stroke-width="6.2"
          stroke-linecap="round"
        />
        <line
          x1="110"
          y1="130"
          x2="110"
          y2="78"
          stroke="#155d54"
          stroke-width="1.5"
          stroke-linecap="round"
          opacity="0.45"
        />
      </g>

      <!-- 短粗时针（暖珊瑚红） -->
      <g :transform="`rotate(${hourAngle} 110 122)`">
        <line
          x1="110"
          y1="128"
          x2="110"
          y2="90"
          stroke="#e76f51"
          stroke-width="9"
          stroke-linecap="round"
        />
        <line
          x1="110"
          y1="128"
          x2="110"
          y2="90"
          stroke="#8f2e17"
          stroke-width="1.8"
          stroke-linecap="round"
          opacity="0.45"
        />
      </g>

      <!-- 中心铜钉 -->
      <circle cx="110" cy="122" r="8" fill="#f6c453" stroke="#3b2a1a" stroke-width="2.6" />
      <circle cx="110" cy="122" r="2.8" fill="#3b2a1a" />
    </svg>

    <!-- 颜色指针图例（点「看指针」才展开） -->
    <div v-if="play.showHint" class="legend" data-clock-legend>
      <span class="leg hour"><i />短红针 = 几点</span>
      <span class="leg min"><i />长绿针 12整 / 6半</span>
    </div>

    <!-- 零文字对错徽章 -->
    <div v-if="play.motion === 'ring'" class="badge ok" data-clock-feedback="correct" aria-hidden="true">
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
      data-clock-feedback="wrong"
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
.clock-stage {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  padding: 12px 14px 14px;
  border: 2.6px solid var(--line);
  border-radius: 26px;
  background: linear-gradient(180deg, #fffaf0 0%, #f3dcb8 100%);
  box-shadow: var(--bevel-wood);
}

.clock-svg {
  width: clamp(190px, 52vw, 232px);
  height: auto;
  display: block;
  cursor: pointer;
}

.dial-num {
  font-size: 16px;
  font-weight: 800;
  fill: #5a3e24;
  font-variant-numeric: tabular-nums;
}

.dial-num.major {
  font-size: 19px;
  font-weight: 900;
  fill: #3b2a1a;
}

.clock-svg.ring {
  animation: alarm-ring 0.45s ease infinite;
}

.clock-svg.shake {
  animation: clock-shake 0.34s ease;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}

.leg {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px 4px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #fffdf8;
  font-size: 0.84rem;
  font-weight: 800;
}

.leg i {
  display: inline-block;
  width: 14px;
  height: 5px;
  border-radius: 999px;
}

.leg.hour i {
  background: #e76f51;
}

.leg.min i {
  background: #2a9d8f;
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

@keyframes alarm-ring {
  0%,
  100% {
    transform: rotate(0deg);
  }
  25% {
    transform: rotate(-5deg);
  }
  75% {
    transform: rotate(5deg);
  }
}

@keyframes clock-shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}

@media (max-height: 680px) {
  .clock-stage {
    padding: 8px 10px 9px;
    border-radius: 20px;
    gap: 4px;
  }

  .clock-svg {
    width: 168px;
  }

  .leg {
    font-size: 0.78rem;
    padding: 2px 8px;
  }
}
</style>
