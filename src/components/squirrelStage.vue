<script setup lang="ts">
import { computed } from 'vue'
import { currentSquirrelProblem, squirrelDoorOpen, type SquirrelPlay } from '../logic/squirrelMove'

const props = defineProps<{
  play: SquirrelPlay
}>()

const emit = defineEmits<{
  speak: []
}>()

const problem = computed(() => currentSquirrelProblem(props.play))
const open = computed(() => squirrelDoorOpen(props.play))

function countList(count: number) {
  return Array.from({ length: Math.max(0, count) }, (_, idx) => idx)
}
</script>

<template>
  <div class="squirrel-stage" data-squirrel :data-motion="play.motion" :data-door="open ? 'open' : 'closed'">
    <!-- 顶部三格故事木牌条：原有松果 → 第一步 → 第二步 = [?] -->
    <div class="story-board">
      <div class="story-ribbon" aria-live="polite">
        <button
          type="button"
          class="plaque start"
          data-squirrel-start
          :data-count="problem.start"
          :aria-label="`树洞原有 ${problem.start} 颗松果，点按朗读题目`"
          @click="emit('speak')"
        >
          <span class="plaque-row">
            <svg class="mini-acorn" viewBox="0 0 20 22" aria-hidden="true">
              <path d="M10 1.5 V4.5" stroke="#5b3b1e" stroke-width="2.2" stroke-linecap="round" />
              <ellipse cx="10" cy="13.5" rx="6.2" ry="7" fill="#d99343" stroke="#3b2a1a" stroke-width="1.8" />
              <path
                d="M3.2 8.8 C3.2 4.8 16.8 4.8 16.8 8.8 Z"
                fill="#7d4f28"
                stroke="#3b2a1a"
                stroke-width="1.8"
                stroke-linejoin="round"
              />
            </svg>
            <span class="num">{{ problem.start }}</span>
          </span>
          <span class="mini-pips" aria-hidden="true">
            <i v-for="n in countList(problem.start)" :key="`st-${n}`" />
          </span>
        </button>

        <span class="arrow" aria-hidden="true">→</span>

        <div class="plaque step" data-squirrel-step="1" :data-op="problem.op1">
          <span class="step-tag" aria-hidden="true">①</span>
          <span class="num">{{ problem.op1 }}{{ problem.step1 }}</span>
        </div>

        <span class="arrow" aria-hidden="true">→</span>

        <div class="plaque step" data-squirrel-step="2" :data-op="problem.op2">
          <span class="step-tag" aria-hidden="true">②</span>
          <span class="num">{{ problem.op2 }}{{ problem.step2 }}</span>
        </div>

        <span class="eq-sign" aria-hidden="true">=</span>

        <div class="blank" :class="{ filled: play.input !== '', cheer: open }" data-squirrel-blank>
          {{ open ? problem.answer : play.input || '?' }}
        </div>
      </div>

      <!-- 第一步记忆脚印桥：只提示第一步算完后的中间松果数 mid，绝不泄露最终答案 -->
      <div v-if="play.showHint" class="mid-bridge" data-squirrel-mid :data-mid="problem.mid">
        <svg class="bridge-arc" viewBox="0 0 112 18" aria-hidden="true">
          <path
            d="M8 2 C8 14, 52 14, 56 16 C60 14, 104 14, 104 2"
            fill="none"
            stroke="#8a5f36"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-dasharray="4 3"
          />
        </svg>
        <div class="mid-pill">
          <svg class="paw-icon" viewBox="0 0 22 22" aria-hidden="true">
            <ellipse cx="11" cy="14.5" rx="5.2" ry="4.2" fill="#c97a3a" stroke="#3b2a1a" stroke-width="1.6" />
            <circle cx="5.2" cy="8.5" r="2.1" fill="#c97a3a" stroke="#3b2a1a" stroke-width="1.5" />
            <circle cx="9.2" cy="6.2" r="2.1" fill="#c97a3a" stroke="#3b2a1a" stroke-width="1.5" />
            <circle cx="13.4" cy="6.2" r="2.1" fill="#c97a3a" stroke="#3b2a1a" stroke-width="1.5" />
            <circle cx="17.1" cy="8.7" r="2.1" fill="#c97a3a" stroke="#3b2a1a" stroke-width="1.5" />
          </svg>
          <span class="mid-num">{{ problem.mid }}</span>
          <span class="mid-acorns" aria-hidden="true">
            <i v-for="n in countList(problem.mid)" :key="`m-${n}`" />
          </span>
        </div>
      </div>
    </div>

    <!-- 中央大橡树树洞与左右两只小松鼠舞台 -->
    <div class="woodland" :class="{ shake: play.motion === 'shake', cheer: open }">
      <!-- 树冠背景装饰 -->
      <div class="canopy" aria-hidden="true">
        <span class="leaf-puff p1" />
        <span class="leaf-puff p2" />
        <span class="leaf-puff p3" />
      </div>

      <div class="scene-row">
        <!-- 左侧①号小松鼠 -->
        <div class="squirrel-actor left" :data-op="problem.op1">
          <span class="actor-chip" :data-op="problem.op1"> ① {{ problem.op1 }}{{ problem.step1 }} </span>
          <svg class="squirrel-svg" viewBox="0 0 92 94" aria-hidden="true">
            <g class="sticker-halo">
              <!-- 蓬松大尾巴 -->
              <path
                d="M27 72 C6 70, 4 38, 19 26 C30 17, 42 26, 35 38 C29 47, 34 56, 36 65 Z"
                fill="#d9793b"
                stroke="#fffdf8"
                stroke-width="6.5"
                stroke-linejoin="round"
              />
              <ellipse cx="47" cy="60" rx="16.5" ry="19" fill="#e08344" stroke="#fffdf8" stroke-width="6.5" />
              <circle cx="50" cy="34" r="15.5" fill="#e68d4f" stroke="#fffdf8" stroke-width="6.5" />
            </g>
            <!-- 尾巴主体 -->
            <path
              d="M27 72 C6 70, 4 38, 19 26 C30 17, 42 26, 35 38 C29 47, 34 56, 36 65 Z"
              fill="#d9793b"
              stroke="#3b2a1a"
              stroke-width="2.5"
              stroke-linejoin="round"
            />
            <path
              d="M18 35 C14 43, 16 55, 24 61"
              fill="none"
              stroke="#f4b17a"
              stroke-width="3"
              stroke-linecap="round"
              opacity="0.7"
            />
            <!-- 耳朵 -->
            <path
              d="M39 22 L36 10 L47 18 Z"
              fill="#d9793b"
              stroke="#3b2a1a"
              stroke-width="2.3"
              stroke-linejoin="round"
            />
            <path
              d="M55 20 L60 9 L63 22 Z"
              fill="#d9793b"
              stroke="#3b2a1a"
              stroke-width="2.3"
              stroke-linejoin="round"
            />
            <!-- 身体与暖白肚皮 -->
            <ellipse cx="47" cy="60" rx="16.5" ry="19" fill="#e08344" stroke="#3b2a1a" stroke-width="2.5" />
            <ellipse cx="50" cy="62" rx="10.5" ry="13" fill="#fff5e4" />
            <!-- 脑袋 -->
            <circle cx="50" cy="34" r="15.5" fill="#e68d4f" stroke="#3b2a1a" stroke-width="2.5" />
            <!-- 腮红与五官 -->
            <circle cx="43" cy="38" r="3" fill="#f28b82" opacity="0.65" />
            <circle cx="60" cy="38" r="2.8" fill="#f28b82" opacity="0.65" />
            <circle cx="46.5" cy="32.5" r="2.4" fill="#3b2a1a" />
            <circle cx="57.5" cy="32.5" r="2.4" fill="#3b2a1a" />
            <circle cx="47.2" cy="31.7" r="0.8" fill="#ffffff" />
            <circle cx="58.2" cy="31.7" r="0.8" fill="#ffffff" />
            <ellipse cx="53" cy="35.8" rx="2.2" ry="1.6" fill="#5b341b" />
            <path
              d="M49.5 39.2 Q53 42.2 56.5 39.2"
              fill="none"
              stroke="#3b2a1a"
              stroke-width="1.8"
              stroke-linecap="round"
            />
            <!-- 小脚丫 -->
            <ellipse cx="41" cy="78.5" rx="6.5" ry="3.4" fill="#c96d32" stroke="#3b2a1a" stroke-width="2.1" />
            <ellipse cx="55" cy="78.5" rx="6.5" ry="3.4" fill="#c96d32" stroke="#3b2a1a" stroke-width="2.1" />
            <!-- 捧着的小松果 -->
            <g transform="translate(59, 47)">
              <ellipse cx="10" cy="12" rx="6.2" ry="7" fill="#e29d45" stroke="#3b2a1a" stroke-width="2.1" />
              <path
                d="M3.2 7.5 C3.2 3.2 16.8 3.2 16.8 7.5 Z"
                fill="#7d4f28"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <path d="M10 1.2 V3.8" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
            </g>
            <ellipse
              cx="58"
              cy="56"
              rx="5.2"
              ry="3.4"
              transform="rotate(16 58 56)"
              fill="#e08344"
              stroke="#3b2a1a"
              stroke-width="2"
            />
          </svg>
        </div>

        <!-- 中央大橡树树干与拱形木门 -->
        <div class="oak-trunk">
          <div class="hollow-arch" :class="{ open }">
            <!-- 答对开门：展示 2×5 十格阵金色松果 -->
            <div v-if="open" class="hollow-inside" data-squirrel-acorns :data-count="problem.answer">
              <div class="acorn-grid">
                <svg
                  v-for="idx in countList(problem.answer)"
                  :key="`ac-${idx}`"
                  class="stored-acorn"
                  data-stored-acorn
                  viewBox="0 0 22 24"
                  aria-hidden="true"
                >
                  <path d="M11 1.5 V4.5" stroke="#ffe7b0" stroke-width="2.1" stroke-linecap="round" />
                  <ellipse
                    cx="11"
                    cy="14.5"
                    rx="6.8"
                    ry="7.4"
                    fill="#f3ae4b"
                    stroke="#3b2a1a"
                    stroke-width="1.9"
                  />
                  <ellipse cx="9" cy="13.5" rx="2" ry="3.2" fill="#ffd98e" opacity="0.65" />
                  <path
                    d="M3.5 9.2 C3.5 4.6 18.5 4.6 18.5 9.2 Z"
                    fill="#8b562a"
                    stroke="#3b2a1a"
                    stroke-width="1.9"
                    stroke-linejoin="round"
                  />
                </svg>
              </div>
            </div>

            <!-- 平时关门：温暖双扇拱形小木门 -->
            <div v-else class="hollow-doors" aria-hidden="true">
              <div class="door-leaf left-leaf">
                <span class="door-ring" />
              </div>
              <div class="door-leaf right-leaf">
                <span class="door-ring" />
              </div>
              <div class="door-emblem">
                <svg viewBox="0 0 24 26">
                  <path d="M12 2 V5" stroke="#5b3b1e" stroke-width="2.2" stroke-linecap="round" />
                  <ellipse cx="12" cy="15.5" rx="7" ry="8" fill="#e59f47" stroke="#3b2a1a" stroke-width="2" />
                  <path
                    d="M4.2 10.2 C4.2 5.4 19.8 5.4 19.8 10.2 Z"
                    fill="#7d4f28"
                    stroke="#3b2a1a"
                    stroke-width="2"
                    stroke-linejoin="round"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- 右侧②号小松鼠 -->
        <div class="squirrel-actor right" :data-op="problem.op2">
          <span class="actor-chip" :data-op="problem.op2"> ② {{ problem.op2 }}{{ problem.step2 }} </span>
          <svg class="squirrel-svg mirror" viewBox="0 0 92 94" aria-hidden="true">
            <g class="sticker-halo">
              <path
                d="M27 72 C6 70, 4 38, 19 26 C30 17, 42 26, 35 38 C29 47, 34 56, 36 65 Z"
                fill="#c86b31"
                stroke="#fffdf8"
                stroke-width="6.5"
                stroke-linejoin="round"
              />
              <ellipse cx="47" cy="60" rx="16.5" ry="19" fill="#d4763b" stroke="#fffdf8" stroke-width="6.5" />
              <circle cx="50" cy="34" r="15.5" fill="#dc8146" stroke="#fffdf8" stroke-width="6.5" />
            </g>
            <path
              d="M27 72 C6 70, 4 38, 19 26 C30 17, 42 26, 35 38 C29 47, 34 56, 36 65 Z"
              fill="#c86b31"
              stroke="#3b2a1a"
              stroke-width="2.5"
              stroke-linejoin="round"
            />
            <path
              d="M18 35 C14 43, 16 55, 24 61"
              fill="none"
              stroke="#f2aa73"
              stroke-width="3"
              stroke-linecap="round"
              opacity="0.7"
            />
            <path
              d="M39 22 L36 10 L47 18 Z"
              fill="#c86b31"
              stroke="#3b2a1a"
              stroke-width="2.3"
              stroke-linejoin="round"
            />
            <path
              d="M55 20 L60 9 L63 22 Z"
              fill="#c86b31"
              stroke="#3b2a1a"
              stroke-width="2.3"
              stroke-linejoin="round"
            />
            <ellipse cx="47" cy="60" rx="16.5" ry="19" fill="#d4763b" stroke="#3b2a1a" stroke-width="2.5" />
            <ellipse cx="50" cy="62" rx="10.5" ry="13" fill="#fff5e4" />
            <circle cx="50" cy="34" r="15.5" fill="#dc8146" stroke="#3b2a1a" stroke-width="2.5" />
            <circle cx="43" cy="38" r="3" fill="#f28b82" opacity="0.65" />
            <circle cx="60" cy="38" r="2.8" fill="#f28b82" opacity="0.65" />
            <circle cx="46.5" cy="32.5" r="2.4" fill="#3b2a1a" />
            <circle cx="57.5" cy="32.5" r="2.4" fill="#3b2a1a" />
            <circle cx="47.2" cy="31.7" r="0.8" fill="#ffffff" />
            <circle cx="58.2" cy="31.7" r="0.8" fill="#ffffff" />
            <ellipse cx="53" cy="35.8" rx="2.2" ry="1.6" fill="#5b341b" />
            <path
              d="M49.5 39.2 Q53 42.2 56.5 39.2"
              fill="none"
              stroke="#3b2a1a"
              stroke-width="1.8"
              stroke-linecap="round"
            />
            <ellipse cx="41" cy="78.5" rx="6.5" ry="3.4" fill="#b85f28" stroke="#3b2a1a" stroke-width="2.1" />
            <ellipse cx="55" cy="78.5" rx="6.5" ry="3.4" fill="#b85f28" stroke="#3b2a1a" stroke-width="2.1" />
            <g transform="translate(59, 47)">
              <ellipse cx="10" cy="12" rx="6.2" ry="7" fill="#e29d45" stroke="#3b2a1a" stroke-width="2.1" />
              <path
                d="M3.2 7.5 C3.2 3.2 16.8 3.2 16.8 7.5 Z"
                fill="#7d4f28"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <path d="M10 1.2 V3.8" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
            </g>
            <ellipse
              cx="58"
              cy="56"
              rx="5.2"
              ry="3.4"
              transform="rotate(16 58 56)"
              fill="#d4763b"
              stroke="#3b2a1a"
              stroke-width="2"
            />
          </svg>
        </div>
      </div>

      <!-- 草地底座 -->
      <div class="moss-ground" aria-hidden="true" />

      <!-- 零文字对错反馈徽章 -->
      <div v-if="open" class="badge ok" data-squirrel-feedback="correct" aria-hidden="true">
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
        data-squirrel-feedback="wrong"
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
.squirrel-stage {
  display: grid;
  gap: 8px;
}

.story-board {
  display: grid;
  gap: 4px;
  padding: 10px 10px 11px;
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
}

.story-ribbon {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  gap: 5px;
  font-variant-numeric: tabular-nums;
}

.plaque {
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  padding: 4px 9px 6px;
  border: 2.4px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(180deg, #fffdf8 0%, #f7e4c3 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #a98055;
  font-weight: 900;
}

.plaque.start {
  cursor: pointer;
  min-width: 60px;
  gap: 3px;
  background: linear-gradient(180deg, #fffdf8 0%, #ffe6b8 100%);
}

.plaque.start:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 1px 0 #a98055;
}

.plaque-row {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.mini-acorn {
  width: 17px;
  height: 19px;
  flex-shrink: 0;
}

.mini-pips {
  display: grid;
  grid-template-columns: repeat(5, 5px);
  gap: 2px;
  justify-content: center;
}

.mini-pips i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #c57d30;
  box-shadow: 0 1px 0 rgba(59, 42, 26, 0.45);
}

.plaque.step {
  min-width: 54px;
  padding-top: 10px;
}

.plaque.step[data-op='+'] {
  background: linear-gradient(180deg, #e7fbf6 0%, #b9ece2 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #4d9a8e;
  color: #15594f;
}

.plaque.step[data-op='-'] {
  background: linear-gradient(180deg, #fff0e9 0%, #ffd2bf 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #bf7056;
  color: #8f3319;
}

.step-tag {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  padding: 0 5px;
  border-radius: 999px;
  background: #fffdf8;
  border: 1.8px solid var(--line);
  font-size: 0.7rem;
  line-height: 1.25;
  color: var(--ink);
}

.num {
  font-size: clamp(1.32rem, 4.9vw, 1.65rem);
  font-weight: 900;
  line-height: 1.05;
}

.arrow,
.eq-sign {
  font-size: 1.15rem;
  font-weight: 900;
  color: #6b4c30;
  flex-shrink: 0;
}

.blank {
  display: inline-grid;
  place-items: center;
  min-width: 52px;
  min-height: 52px;
  padding: 2px 10px;
  border: 2.5px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(180deg, #e2be8b 0%, #f1d7b0 100%);
  box-shadow:
    inset 0 3px 6px rgba(59, 42, 26, 0.2),
    0 2px 0 rgba(255, 253, 248, 0.85);
  color: rgba(59, 42, 26, 0.65);
  font-size: clamp(1.45rem, 5.4vw, 1.8rem);
  font-weight: 900;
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

.mid-bridge {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-left: clamp(12px, 5vw, 32px);
  margin-top: -2px;
}

.bridge-arc {
  width: 118px;
  height: 15px;
  margin-left: 6px;
}

.mid-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px 5px 9px;
  border: 2.3px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf7 0%, #ffe3a8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2.5px 0 #b38042;
}

.paw-icon {
  width: 19px;
  height: 19px;
  flex-shrink: 0;
}

.mid-num {
  font-size: 1.28rem;
  font-weight: 900;
  color: #4b2f16;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.mid-acorns {
  display: grid;
  grid-template-columns: repeat(5, 8px);
  gap: 3px;
  align-items: center;
}

.mid-acorns i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #d98829;
  border: 1.4px solid #3b2a1a;
}

/* 橡树森林舞台 */
.woodland {
  position: relative;
  overflow: hidden;
  padding: 18px 8px 12px;
  border: 2.6px solid var(--line);
  border-radius: 26px;
  background: linear-gradient(180deg, #dff3ea 0%, #eef7dc 64%, #cbe3a8 100%);
  box-shadow: var(--bevel-wood);
}

.canopy {
  position: absolute;
  inset: -14px -10px auto -10px;
  height: 36px;
  display: flex;
  justify-content: space-between;
  pointer-events: none;
}

.leaf-puff {
  flex: 1;
  height: 34px;
  border-radius: 0 0 42px 42px;
  background: linear-gradient(180deg, #74b868 0%, #5c9e52 100%);
  border-bottom: 2.4px solid rgba(59, 42, 26, 0.55);
}

.leaf-puff.p2 {
  height: 40px;
  margin: 0 -8px;
  background: linear-gradient(180deg, #83c575 0%, #68aa5c 100%);
}

.scene-row {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(68px, 1fr) minmax(136px, 1.38fr) minmax(68px, 1fr);
  align-items: end;
  gap: 4px;
}

.squirrel-actor {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}

.actor-chip {
  padding: 2px 9px 3px;
  border: 2px solid var(--line);
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 900;
  background: #fffdf8;
  box-shadow: 0 2px 0 rgba(59, 42, 26, 0.25);
  font-variant-numeric: tabular-nums;
}

.actor-chip[data-op='+'] {
  background: #dff8f2;
  color: #15594f;
}

.actor-chip[data-op='-'] {
  background: #ffece4;
  color: #8f3319;
}

.squirrel-svg {
  width: clamp(70px, 20vw, 88px);
  height: auto;
  display: block;
}

.squirrel-svg.mirror {
  transform: scaleX(-1);
}

.woodland.cheer .squirrel-actor.left .squirrel-svg {
  animation: hop-left 0.5s ease;
}

.woodland.cheer .squirrel-actor.right .squirrel-svg {
  animation: hop-right 0.5s ease;
}

.oak-trunk {
  position: relative;
  display: grid;
  place-items: center;
  padding: 12px 12px 8px;
  border: 2.6px solid var(--line);
  border-radius: 34px 34px 18px 18px;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(74, 45, 21, 0.14) 0px,
      rgba(74, 45, 21, 0.14) 3px,
      transparent 3px,
      transparent 16px
    ),
    linear-gradient(180deg, #9d6b3f 0%, #7f522c 100%);
  box-shadow:
    inset 0 3px 0 rgba(255, 232, 198, 0.35),
    0 4px 0 #55351a;
}

.hollow-arch {
  width: 100%;
  min-height: 102px;
  border: 2.6px solid var(--line);
  border-radius: 48px 48px 14px 14px;
  overflow: hidden;
  position: relative;
  background: radial-gradient(circle at 50% 42%, #4e2f16 0%, #2d190a 100%);
  display: grid;
  place-items: center;
}

.hollow-arch.open {
  background: radial-gradient(circle at 50% 38%, #7a4b21 0%, #43260f 100%);
  box-shadow: inset 0 0 16px rgba(255, 212, 117, 0.48);
}

.hollow-inside {
  width: 100%;
  padding: 12px 8px 8px;
  display: grid;
  place-items: center;
}

.acorn-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 22px));
  gap: 4px 3px;
  justify-content: center;
  align-items: center;
}

.stored-acorn {
  width: 21px;
  height: 23px;
  filter: drop-shadow(0 2px 0 rgba(32, 18, 7, 0.55));
}

.hollow-doors {
  position: relative;
  width: 100%;
  height: 102px;
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.door-leaf {
  position: relative;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(120, 74, 34, 0.16) 0px,
      rgba(120, 74, 34, 0.16) 2px,
      transparent 2px,
      transparent 12px
    ),
    linear-gradient(180deg, #deb078 0%, #be874c 100%);
  box-shadow: inset 0 2px 0 rgba(255, 245, 225, 0.6);
}

.left-leaf {
  border-right: 1.6px solid var(--line);
}

.right-leaf {
  border-left: 1.6px solid var(--line);
}

.door-ring {
  position: absolute;
  top: 56%;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  border: 2.2px solid #3b2a1a;
  background: #f6c453;
}

.left-leaf .door-ring {
  right: 7px;
}

.right-leaf .door-ring {
  left: 7px;
}

.door-emblem {
  position: absolute;
  top: 24%;
  left: 50%;
  transform: translateX(-50%);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2.2px solid var(--line);
  background: #fff6e3;
  display: grid;
  place-items: center;
  box-shadow: 0 2px 0 rgba(59, 42, 26, 0.3);
}

.door-emblem svg {
  width: 20px;
  height: 22px;
}

.moss-ground {
  position: relative;
  z-index: 0;
  height: 12px;
  margin: -6px -4px -4px;
  border-radius: 999px;
  background: linear-gradient(180deg, #86c46a 0%, #64a34b 100%);
  border: 2px solid rgba(59, 42, 26, 0.45);
}

.badge {
  position: absolute;
  top: 6px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 3;
  width: 40px;
  height: 40px;
  pointer-events: none;
  filter: drop-shadow(0 3px 0 rgba(59, 42, 26, 0.28));
}

.woodland.shake .oak-trunk {
  animation: door-shake 0.34s ease;
}

@keyframes door-shake {
  20% {
    transform: translateX(-6px);
  }
  50% {
    transform: translateX(6px);
  }
  80% {
    transform: translateX(-4px);
  }
}

@keyframes hop-left {
  40% {
    transform: translateY(-7px);
  }
}

@keyframes hop-right {
  40% {
    transform: scaleX(-1) translateY(-7px);
  }
}

@media (max-height: 680px) {
  .squirrel-stage {
    gap: 5px;
  }

  .story-board {
    padding: 6px 8px 7px;
    border-radius: 18px;
  }

  .plaque,
  .blank {
    min-height: 42px;
    border-radius: 13px;
  }

  .plaque.start {
    min-width: 52px;
  }

  .plaque.step {
    min-width: 48px;
    padding-top: 8px;
  }

  .num {
    font-size: 1.2rem;
  }

  .blank {
    min-width: 44px;
    font-size: 1.32rem;
  }

  .bridge-arc {
    height: 10px;
  }

  .mid-pill {
    padding: 2px 10px 3px 7px;
  }

  .mid-num {
    font-size: 1.1rem;
  }

  .woodland {
    padding: 12px 6px 8px;
    border-radius: 20px;
  }

  .squirrel-svg {
    width: 58px;
  }

  .oak-trunk {
    padding: 8px 9px 6px;
  }

  .hollow-arch,
  .hollow-doors {
    min-height: 78px;
    height: 78px;
  }

  .stored-acorn {
    width: 17px;
    height: 19px;
  }
}
</style>
