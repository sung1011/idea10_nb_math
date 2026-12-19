<script setup lang="ts">
import { computed } from 'vue'
import { currentTenboxProblem, type TenboxPlay } from '../logic/tenboxMove'

const props = defineProps<{
  play: TenboxPlay
}>()

const problem = computed(() => currentTenboxProblem(props.play))
const isAdd = computed(() => problem.value.op === '+')
const cheered = computed(() => props.play.motion === 'cheer')
const splitActive = computed(() => props.play.showHint || cheered.value)

/** 凑十加法：左箱原有 a 颗，缺 need = 10 - a 颗，右盘剩 remain = b - need 颗 */
const needToTen = computed(() => (isAdd.value ? 10 - problem.value.a : 0))
const addLeftSlots = computed(() => {
  const a = problem.value.a
  return Array.from({ length: 10 }, (_, idx) => {
    if (idx < a) return 'coral' as const
    if (splitActive.value) return 'moved' as const
    return 'empty' as const
  })
})
const addRightCubes = computed(() => {
  const count = splitActive.value ? Math.max(0, problem.value.b - needToTen.value) : problem.value.b
  return Array.from({ length: count }, (_, idx) => idx)
})

/** 破十减法：左箱满 10 颗，拆解时划掉 b 颗剩 10 - b 颗；右盘放 a - 10 颗散块 */
const subLeftSlots = computed(() => {
  const b = problem.value.b
  return Array.from({ length: 10 }, (_, idx) => {
    if (splitActive.value && idx >= 10 - b) return 'crossed' as const
    return 'coral' as const
  })
})
const subRightCubes = computed(() => {
  const ones = Math.max(0, problem.value.a - 10)
  return Array.from({ length: ones }, (_, idx) => idx)
})
</script>

<template>
  <div
    class="tenbox-stage"
    data-tenbox
    :data-op="problem.op"
    :data-motion="play.motion"
    :data-split="splitActive ? 'true' : 'false'"
  >
    <!-- 顶部算式木牌 -->
    <div class="eq-bar" :class="{ shake: play.motion === 'shake' }" aria-live="polite">
      <span class="num">{{ problem.a }}</span>
      <span class="op">{{ problem.op }}</span>
      <span class="num">{{ problem.b }}</span>
      <span class="op">=</span>
      <span
        class="blank"
        :class="{ filled: play.input !== '', cheer: cheered }"
        data-tenbox-blank
      >
        {{ cheered ? problem.answer : play.input || '?' }}
      </span>
    </div>

    <!-- 十格装箱 / 破十拆箱木盘舞台 -->
    <div class="tray-stage" :class="{ shake: play.motion === 'shake', cheer: cheered }">
      <!-- 左侧十格箱 -->
      <div class="box-col">
        <div class="box-badge" :class="{ full: !isAdd || splitActive }">
          <span v-if="!isAdd || splitActive">10</span>
          <span v-else>{{ problem.a }} / 10</span>
        </div>
        <div class="ten-crate" :class="{ sealed: isAdd && splitActive }" data-tenbox-crate>
          <div
            v-for="(slot, idx) in isAdd ? addLeftSlots : subLeftSlots"
            :key="`l-${idx}`"
            class="cell"
            :class="slot"
            :data-slot-state="slot"
          >
            <span v-if="slot === 'crossed'" class="cross-mark" aria-hidden="true">×</span>
          </div>
        </div>
      </div>

      <!-- 中间操作提示标签（凑十箭头 / 减号） -->
      <div class="mid-connector" aria-hidden="true">
        <template v-if="isAdd">
          <span class="conn-pill" :class="{ active: splitActive }">
            {{ splitActive ? `← +${needToTen}` : '+' }}
          </span>
        </template>
        <template v-else>
          <span class="conn-pill sub" :class="{ active: splitActive }">
            {{ splitActive ? `拆 10−${problem.b}` : `−${problem.b}` }}
          </span>
        </template>
      </div>

      <!-- 右侧散块托盘 -->
      <div class="box-col">
        <div class="box-badge loose">
          <span v-if="isAdd">{{ splitActive ? problem.b - needToTen : problem.b }}</span>
          <span v-else>+ {{ problem.a - 10 }}</span>
        </div>
        <div class="loose-tray" data-tenbox-loose>
          <span
            v-for="idx in isAdd ? addRightCubes : subRightCubes"
            :key="`r-${idx}`"
            class="loose-cube"
            :class="{ teal: isAdd, gold: !isAdd }"
          />
          <span
            v-if="(isAdd ? addRightCubes : subRightCubes).length === 0"
            class="empty-dot"
            aria-hidden="true"
          />
        </div>
      </div>

      <!-- 对错反馈徽章 -->
      <div v-if="cheered" class="badge ok" data-tenbox-feedback="correct" aria-hidden="true">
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
        data-tenbox-feedback="wrong"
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
  </div>
</template>

<style scoped>
.tenbox-stage {
  display: grid;
  gap: 8px;
}

.eq-bar {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  padding: 12px 14px 13px;
  border: 2.6px solid var(--line);
  border-radius: 24px;
  background:
    repeating-linear-gradient(
      180deg,
      rgba(205, 160, 108, 0.08) 0px,
      rgba(205, 160, 108, 0.08) 2px,
      transparent 2px,
      transparent 15px
    ),
    linear-gradient(180deg, #fdf2df 0%, #f1d7ae 100%);
  box-shadow: var(--bevel-wood);
  font-size: clamp(2.05rem, 9.2vw, 2.85rem);
  font-weight: 900;
  line-height: 1.05;
  font-variant-numeric: tabular-nums;
}

.op {
  color: #6b4c30;
}

.blank {
  display: inline-grid;
  place-items: center;
  min-width: 1.65em;
  min-height: 1.28em;
  padding: 2px 10px;
  border: 2.5px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(180deg, #e2be8b 0%, #f1d7b0 100%);
  box-shadow:
    inset 0 3px 6px rgba(59, 42, 26, 0.2),
    0 2px 0 rgba(255, 253, 248, 0.85);
  color: rgba(59, 42, 26, 0.65);
}

.blank.filled {
  background: linear-gradient(180deg, #fffdf8 0%, #ffeac4 100%);
  color: var(--ink);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #c9995a;
}

.blank.cheer {
  background: linear-gradient(180deg, #63d7c7 0%, #2a9d8f 100%);
  color: #fffdf8;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 3px 0 #19685e;
}

.tray-stage {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.32fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  padding: 12px 10px 14px;
  border: 2.6px solid var(--line);
  border-radius: 26px;
  background: linear-gradient(180deg, #fffaf0 0%, #f4dfc0 100%);
  box-shadow: var(--bevel-wood);
}

.box-col {
  display: grid;
  justify-items: center;
  gap: 6px;
}

.box-badge {
  padding: 2px 10px 3px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #fffdf8;
  font-size: 0.84rem;
  font-weight: 900;
  color: #5b3f26;
  font-variant-numeric: tabular-nums;
}

.box-badge.full {
  background: linear-gradient(180deg, #ffe7a1 0%, #f6c453 100%);
  color: #4a2e10;
}

.box-badge.loose {
  background: #e4f7f4;
  color: #165e55;
}

.ten-crate {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 28px));
  gap: 5px;
  padding: 8px;
  border: 2.5px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(180deg, #d8ab74 0%, #c18e54 100%);
  box-shadow:
    inset 0 3px 6px rgba(59, 42, 26, 0.28),
    0 3px 0 #8a5e32;
}

.ten-crate.sealed {
  border-color: #1f7a6e;
  box-shadow:
    inset 0 0 0 2px #ffe699,
    0 0 0 3px rgba(42, 157, 143, 0.25),
    0 3px 0 #1f7a6e;
}

.cell {
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 2px solid var(--line);
  display: grid;
  place-items: center;
  transition: transform 0.22s ease, background 0.22s ease;
}

.cell.empty {
  border-style: dashed;
  border-color: rgba(59, 42, 26, 0.45);
  background: rgba(255, 250, 240, 0.45);
}

.cell.coral {
  background: linear-gradient(180deg, #ff9f84 0%, #e76f51 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 2px 0 #9f3e26;
}

.cell.moved {
  background: linear-gradient(180deg, #64dcd0 0%, #2a9d8f 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 2px 0 #18645b;
  transform: scale(1.04);
}

.cell.crossed {
  background: rgba(255, 240, 232, 0.65);
  border-style: dashed;
  border-color: #c2553a;
}

.cross-mark {
  font-size: 1.15rem;
  font-weight: 900;
  color: #c2553a;
  line-height: 1;
}

.mid-connector {
  display: grid;
  place-items: center;
}

.conn-pill {
  padding: 4px 8px;
  border: 2.2px solid var(--line);
  border-radius: 999px;
  background: #fffdf8;
  font-size: 0.85rem;
  font-weight: 900;
  color: #5b3f26;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.conn-pill.active {
  background: linear-gradient(180deg, #d8f8f2 0%, #a5e6dc 100%);
  color: #14594f;
}

.conn-pill.sub.active {
  background: linear-gradient(180deg, #ffece5 0%, #ffcab7 100%);
  color: #8f3319;
}

.loose-tray {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 24px));
  gap: 5px;
  min-width: 112px;
  min-height: 76px;
  padding: 8px;
  align-content: center;
  justify-content: center;
  border: 2.4px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(180deg, #fdf6e9 0%, #edd7b6 100%);
  box-shadow: inset 0 2px 5px rgba(59, 42, 26, 0.14);
}

.loose-cube {
  width: 24px;
  height: 24px;
  border-radius: 7px;
  border: 2px solid var(--line);
}

.loose-cube.teal {
  background: linear-gradient(180deg, #64dcd0 0%, #2a9d8f 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 2px 0 #18645b;
}

.loose-cube.gold {
  background: linear-gradient(180deg, #ffe294 0%, #f4a261 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 2px 0 #9e5d24;
}

.empty-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(59, 42, 26, 0.2);
}

.badge {
  position: absolute;
  top: 6px;
  right: 8px;
  width: 40px;
  height: 40px;
  pointer-events: none;
  filter: drop-shadow(0 3px 0 rgba(59, 42, 26, 0.28));
}

.shake {
  animation: shake 0.3s ease;
}

@keyframes shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}

@media (max-height: 680px) {
  .tenbox-stage {
    gap: 5px;
  }

  .eq-bar {
    padding: 7px 10px 8px;
    border-radius: 18px;
    font-size: clamp(1.7rem, 7.8vw, 2.2rem);
  }

  .tray-stage {
    padding: 8px 8px 9px;
    border-radius: 20px;
    gap: 5px;
  }

  .ten-crate {
    grid-template-columns: repeat(5, 23px);
    gap: 4px;
    padding: 6px;
  }

  .cell {
    width: 23px;
    height: 23px;
    border-radius: 6px;
  }

  .loose-tray {
    grid-template-columns: repeat(4, 20px);
    min-width: 94px;
    min-height: 60px;
    gap: 4px;
    padding: 6px;
  }

  .loose-cube {
    width: 20px;
    height: 20px;
  }
}
</style>
