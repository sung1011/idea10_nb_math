<script setup lang="ts">
import { computed } from 'vue'
import type { Problem } from '../logic/makeProblem'

const props = defineProps<{
  problem: Problem
}>()

const useBaseTen = computed(() => props.problem.a > 20 || props.problem.b > 20)

function rangeList(count: number) {
  return Array.from({ length: Math.max(0, count) }, (_, index) => index)
}

function splitBaseTen(value: number) {
  const tens = Math.floor(value / 10)
  const ones = value % 10
  return {
    rods: rangeList(Math.min(tens, 20)),
    extraTens: tens > 20 ? tens - 20 : 0,
    ones: rangeList(ones),
  }
}

const left = computed(() => rangeList(props.problem.a))
const right = computed(() => rangeList(props.problem.b))
const total = computed(() => rangeList(props.problem.a))

const leftDecomp = computed(() => splitBaseTen(props.problem.a))
const rightDecomp = computed(() => splitBaseTen(props.problem.b))

const subBaseTen = computed(() => {
  const a = props.problem.a
  const b = props.problem.b
  const aTens = Math.floor(a / 10)
  const aOnes = a % 10
  const bTens = Math.floor(b / 10)
  const bOnes = b % 10
  if (aTens > 20) {
    return {
      compact: true as const,
      aTens,
      aOnes: rangeList(aOnes),
      bTens,
      bOnes: rangeList(bOnes),
    }
  }
  const borrowed = aOnes < bOnes && aTens > 0
  const totalRods = borrowed ? aTens - 1 : aTens
  const totalOnes = borrowed ? aOnes + 10 : aOnes
  return {
    compact: false as const,
    borrowed,
    rods: rangeList(totalRods),
    keepRods: Math.max(0, totalRods - bTens),
    ones: rangeList(totalOnes),
    keepOnes: Math.max(0, totalOnes - bOnes),
  }
})
</script>

<template>
  <div class="hint" aria-live="polite">
    <template v-if="problem.op === '+'">
      <p class="caption">左边 {{ problem.a }} 块，再添 {{ problem.b }} 块</p>
      <div class="tray">
        <template v-if="!useBaseTen">
          <div class="ten-frame" data-ten-frame="left">
            <span v-if="left.length === 0" class="empty">空</span>
            <svg
              v-for="item in left"
              :key="`l${item}`"
              class="cube left"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <polygon
                points="16,3 29,10 16,17 3,10"
                fill="#52cfc0"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <polygon
                points="3,10 16,17 16,29 3,22"
                fill="#2a9d8f"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <polygon
                points="16,17 29,10 29,22 16,29"
                fill="#1d7066"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <span class="plus">+</span>
          <div class="ten-frame" data-ten-frame="right">
            <span v-if="right.length === 0" class="empty">空</span>
            <svg
              v-for="item in right"
              :key="`r${item}`"
              class="cube right"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <polygon
                points="16,3 29,10 16,17 3,10"
                fill="#f99c82"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <polygon
                points="3,10 16,17 16,29 3,22"
                fill="#e76f51"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <polygon
                points="16,17 29,10 29,22 16,29"
                fill="#c34e31"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
            </svg>
          </div>
        </template>

        <template v-else>
          <div class="base10" data-base10="left">
            <span v-if="problem.a === 0" class="empty">空</span>
            <span v-if="leftDecomp.extraTens > 0" class="bundle"
              >10×{{ leftDecomp.rods.length + leftDecomp.extraTens }}</span
            >
            <template v-else>
              <svg
                v-for="r in leftDecomp.rods"
                :key="`lr${r}`"
                class="rod left"
                viewBox="0 0 16 44"
                aria-hidden="true"
              >
                <rect
                  x="2"
                  y="2"
                  width="12"
                  height="40"
                  rx="3"
                  fill="#2a9d8f"
                  stroke="#3b2a1a"
                  stroke-width="2"
                />
                <path
                  d="M2 10h12M2 18h12M2 26h12M2 34h12"
                  stroke="rgba(255,253,248,0.55)"
                  stroke-width="1.3"
                />
              </svg>
            </template>
            <svg
              v-for="u in leftDecomp.ones"
              :key="`lu${u}`"
              class="cube left small"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <polygon points="16,3 29,10 16,17 3,10" fill="#52cfc0" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="3,10 16,17 16,29 3,22" fill="#2a9d8f" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="16,17 29,10 29,22 16,29" fill="#1d7066" stroke="#3b2a1a" stroke-width="2.2" />
            </svg>
          </div>
          <span class="plus">+</span>
          <div class="base10" data-base10="right">
            <span v-if="problem.b === 0" class="empty">空</span>
            <span v-if="rightDecomp.extraTens > 0" class="bundle coral"
              >10×{{ rightDecomp.rods.length + rightDecomp.extraTens }}</span
            >
            <template v-else>
              <svg
                v-for="r in rightDecomp.rods"
                :key="`rr${r}`"
                class="rod right"
                viewBox="0 0 16 44"
                aria-hidden="true"
              >
                <rect
                  x="2"
                  y="2"
                  width="12"
                  height="40"
                  rx="3"
                  fill="#e76f51"
                  stroke="#3b2a1a"
                  stroke-width="2"
                />
                <path
                  d="M2 10h12M2 18h12M2 26h12M2 34h12"
                  stroke="rgba(255,253,248,0.55)"
                  stroke-width="1.3"
                />
              </svg>
            </template>
            <svg
              v-for="u in rightDecomp.ones"
              :key="`ru${u}`"
              class="cube right small"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <polygon points="16,3 29,10 16,17 3,10" fill="#f99c82" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="3,10 16,17 16,29 3,22" fill="#e76f51" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="16,17 29,10 29,22 16,29" fill="#c34e31" stroke="#3b2a1a" stroke-width="2.2" />
            </svg>
          </div>
        </template>
      </div>
    </template>

    <template v-else>
      <p class="caption">一共 {{ problem.a }} 块，拿走 {{ problem.b }} 块</p>
      <div class="tray">
        <div v-if="!useBaseTen" class="ten-frame" data-ten-frame="sub">
          <span v-if="total.length === 0" class="empty">空</span>
          <svg
            v-for="item in total"
            :key="`t${item}`"
            class="cube left"
            :class="{ gone: item >= problem.a - problem.b }"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <template v-if="item < problem.a - problem.b">
              <polygon
                points="16,3 29,10 16,17 3,10"
                fill="#52cfc0"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <polygon
                points="3,10 16,17 16,29 3,22"
                fill="#2a9d8f"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
              <polygon
                points="16,17 29,10 29,22 16,29"
                fill="#1d7066"
                stroke="#3b2a1a"
                stroke-width="2.1"
                stroke-linejoin="round"
              />
            </template>
            <template v-else>
              <polygon
                points="16,3 29,10 29,22 16,29 3,22 3,10"
                fill="rgba(255, 253, 248, 0.45)"
                stroke="#8a6f57"
                stroke-width="2"
                stroke-dasharray="3.2 2.6"
                stroke-linejoin="round"
              />
              <polyline
                points="3,10 16,17 29,10"
                fill="none"
                stroke="#8a6f57"
                stroke-width="1.6"
                stroke-dasharray="3 2.6"
              />
              <line
                x1="16"
                y1="17"
                x2="16"
                y2="29"
                stroke="#8a6f57"
                stroke-width="1.6"
                stroke-dasharray="3 2.6"
              />
            </template>
          </svg>
        </div>

        <template v-else-if="subBaseTen.compact">
          <div class="base10" data-base10="sub">
            <span class="bundle">10×{{ subBaseTen.aTens }}</span>
            <svg
              v-for="u in subBaseTen.aOnes"
              :key="`sau${u}`"
              class="cube left small"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <polygon points="16,3 29,10 16,17 3,10" fill="#52cfc0" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="3,10 16,17 16,29 3,22" fill="#2a9d8f" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="16,17 29,10 29,22 16,29" fill="#1d7066" stroke="#3b2a1a" stroke-width="2.2" />
            </svg>
          </div>
          <span class="plus">−</span>
          <div class="base10" data-base10="sub-take">
            <span v-if="subBaseTen.bTens > 0" class="bundle coral">10×{{ subBaseTen.bTens }}</span>
            <svg
              v-for="u in subBaseTen.bOnes"
              :key="`sbu${u}`"
              class="cube right small"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <polygon points="16,3 29,10 16,17 3,10" fill="#f99c82" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="3,10 16,17 16,29 3,22" fill="#e76f51" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="16,17 29,10 29,22 16,29" fill="#c34e31" stroke="#3b2a1a" stroke-width="2.2" />
            </svg>
            <span v-if="subBaseTen.bTens === 0 && subBaseTen.bOnes.length === 0" class="empty">空</span>
          </div>
        </template>

        <div v-else class="base10" data-base10="sub" :data-borrowed="subBaseTen.borrowed ? 'true' : 'false'">
          <span v-if="subBaseTen.rods.length === 0 && subBaseTen.ones.length === 0" class="empty">空</span>
          <svg
            v-for="r in subBaseTen.rods"
            :key="`sr${r}`"
            class="rod left"
            :class="{ gone: r >= subBaseTen.keepRods }"
            viewBox="0 0 16 44"
            aria-hidden="true"
          >
            <template v-if="r < subBaseTen.keepRods">
              <rect
                x="2"
                y="2"
                width="12"
                height="40"
                rx="3"
                fill="#2a9d8f"
                stroke="#3b2a1a"
                stroke-width="2"
              />
              <path d="M2 10h12M2 18h12M2 26h12M2 34h12" stroke="rgba(255,253,248,0.55)" stroke-width="1.3" />
            </template>
            <template v-else>
              <rect
                x="2"
                y="2"
                width="12"
                height="40"
                rx="3"
                fill="rgba(255, 253, 248, 0.45)"
                stroke="#8a6f57"
                stroke-width="2"
                stroke-dasharray="3.2 2.4"
              />
              <line
                x1="3"
                y1="7"
                x2="13"
                y2="37"
                stroke="#b84b30"
                stroke-width="1.8"
                stroke-linecap="round"
                opacity="0.7"
              />
            </template>
          </svg>
          <svg
            v-for="u in subBaseTen.ones"
            :key="`su${u}`"
            class="cube left small"
            :class="{ gone: u >= subBaseTen.keepOnes }"
            viewBox="0 0 32 32"
            aria-hidden="true"
          >
            <template v-if="u < subBaseTen.keepOnes">
              <polygon points="16,3 29,10 16,17 3,10" fill="#52cfc0" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="3,10 16,17 16,29 3,22" fill="#2a9d8f" stroke="#3b2a1a" stroke-width="2.2" />
              <polygon points="16,17 29,10 29,22 16,29" fill="#1d7066" stroke="#3b2a1a" stroke-width="2.2" />
            </template>
            <template v-else>
              <polygon
                points="16,3 29,10 29,22 16,29 3,22 3,10"
                fill="rgba(255, 253, 248, 0.45)"
                stroke="#8a6f57"
                stroke-width="2"
                stroke-dasharray="3.2 2.6"
                stroke-linejoin="round"
              />
              <polyline
                points="3,10 16,17 29,10"
                fill="none"
                stroke="#8a6f57"
                stroke-width="1.6"
                stroke-dasharray="3 2.6"
              />
              <line
                x1="16"
                y1="17"
                x2="16"
                y2="29"
                stroke="#8a6f57"
                stroke-width="1.6"
                stroke-dasharray="3 2.6"
              />
            </template>
          </svg>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.hint {
  padding: 9px 12px 11px;
  border: 2.5px solid var(--line);
  border-radius: 22px;
  background: linear-gradient(180deg, #f7e3c4 0%, #ebd0a7 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 253, 248, 0.8),
    0 4px 0 #9f7548,
    0 6px 12px rgba(59, 42, 26, 0.1);
}

.caption {
  margin: 0 0 6px;
  color: #5e442c;
  font-size: 0.9rem;
  font-weight: 800;
  text-align: center;
}

.tray {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px 12px;
  min-height: 44px;
  padding: 8px 10px;
  border: 2px solid rgba(59, 42, 26, 0.45);
  border-radius: 16px;
  background: #e5c699;
  box-shadow:
    inset 0 3px 6px rgba(59, 42, 26, 0.16),
    0 1px 0 rgba(255, 253, 248, 0.7);
}

.ten-frame {
  display: grid;
  grid-template-columns: repeat(5, auto);
  justify-content: center;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: 12px;
  background: rgba(255, 249, 236, 0.42);
  border: 1.5px dashed rgba(94, 68, 44, 0.28);
}

.base10 {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: 12px;
  background: rgba(255, 249, 236, 0.42);
}

.cube {
  width: 27px;
  height: 27px;
  display: block;
  filter: drop-shadow(0 2px 1px rgba(59, 42, 26, 0.18));
}

.cube.small {
  width: 22px;
  height: 22px;
}

.rod {
  width: 14px;
  height: 38px;
  display: block;
  filter: drop-shadow(0 2px 1px rgba(59, 42, 26, 0.18));
}

.bundle {
  padding: 3px 8px;
  border: 2px solid var(--line);
  border-radius: 10px;
  background: #2a9d8f;
  color: #fffdf8;
  font-size: 0.85rem;
  font-weight: 800;
}

.bundle.coral {
  background: #e76f51;
}

.cube.gone,
.rod.gone {
  opacity: 0.72;
  filter: none;
}

.plus {
  padding: 0 2px;
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--ink);
}

.empty {
  grid-column: 1 / -1;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(255, 253, 248, 0.55);
  color: var(--muted);
  font-size: 0.88rem;
  font-weight: 800;
}

@media (max-height: 680px) {
  .hint {
    padding: 6px 8px 7px;
    border-radius: 18px;
  }

  .caption {
    margin-bottom: 4px;
    font-size: 0.82rem;
  }

  .tray {
    gap: 5px 7px;
    min-height: 36px;
    padding: 5px 6px;
  }

  .ten-frame {
    gap: 2.5px;
    padding: 3px 4px;
  }

  .cube {
    width: 19px;
    height: 19px;
  }

  .cube.small {
    width: 17px;
    height: 17px;
  }

  .rod {
    width: 11px;
    height: 30px;
  }
}
</style>
