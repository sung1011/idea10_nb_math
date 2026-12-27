<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { parentLockPassed, rollParentLock } from '../logic/parentLock'

const props = defineProps<{
  rounds: number
  limit: number
}>()

const emit = defineEmits<{
  rest: []
  unlock: []
}>()

const lock = ref(rollParentLock())
const asking = ref(false)
const lockInput = ref('')
const restBtn = ref<HTMLButtonElement | null>(null)
const passed = computed(() => parentLockPassed(lock.value, lockInput.value))

function askParent() {
  lock.value = rollParentLock()
  lockInput.value = ''
  asking.value = true
}

function onUnlock() {
  if (!passed.value) return
  emit('unlock')
}

onMounted(() => {
  restBtn.value?.focus()
})

const title = computed(() => `今天已经玩了 ${props.rounds} 轮啦！`)
</script>

<template>
  <div class="backdrop" data-rest-reminder role="dialog" aria-modal="true" aria-labelledby="rest-title">
    <section class="card">
      <div class="scene" aria-hidden="true">
        <svg viewBox="0 0 160 84" class="scene-svg">
          <rect x="0" y="62" width="160" height="22" rx="10" fill="#cfe7b4" />
          <circle cx="132" cy="18" r="11" fill="#f6c453" stroke="#3b2a1a" stroke-width="2" />
          <rect x="34" y="40" width="8" height="26" rx="3" fill="#b07f4a" stroke="#3b2a1a" stroke-width="2" />
          <circle cx="38" cy="32" r="18" fill="#6fbf73" stroke="#3b2a1a" stroke-width="2.2" />
          <rect
            x="104"
            y="46"
            width="6"
            height="20"
            rx="3"
            fill="#b07f4a"
            stroke="#3b2a1a"
            stroke-width="2"
          />
          <circle cx="107" cy="40" r="13" fill="#8bd18e" stroke="#3b2a1a" stroke-width="2.2" />
          <g transform="translate(70 42)">
            <circle r="15" fill="#fff4e4" stroke="#3b2a1a" stroke-width="2.2" />
            <path d="M-8 -1 q3 3 6 0" fill="none" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
            <path d="M2 -1 q3 3 6 0" fill="none" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
            <path d="M-4 7 q4 3 8 0" fill="none" stroke="#3b2a1a" stroke-width="2" stroke-linecap="round" />
            <circle cx="-10" cy="5" r="2.6" fill="#f3a48d" />
            <circle cx="10" cy="5" r="2.6" fill="#f3a48d" />
          </g>
        </svg>
      </div>

      <h2 id="rest-title" class="title">{{ title }}</h2>
      <p class="tip">眨眨眼，看看远处的绿树，<br />喝口水，休息一下吧～</p>
      <p class="goal" data-rest-limit>今日约定：{{ limit }} 轮</p>

      <button ref="restBtn" type="button" class="rest" data-rest-ok @click="emit('rest')">
        好的，休息一下
      </button>

      <button v-if="!asking" type="button" class="parent-link" data-rest-ask @click="askParent">
        家长：再玩一会儿
      </button>
      <div v-else class="parent-box" data-rest-lock>
        <label class="parent-lock" :data-rest-lock-a="lock.a" :data-rest-lock-b="lock.b">
          <span>家长确认：{{ lock.a }} × {{ lock.b }} =</span>
          <input
            v-model="lockInput"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            class="lock-input"
            data-rest-lock-input
            aria-label="家长确认乘法答案"
            placeholder="?"
          />
        </label>
        <button type="button" class="unlock" data-rest-unlock :disabled="!passed" @click="onUnlock">
          今天不再提醒
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(42, 28, 16, 0.5);
  backdrop-filter: blur(3px);
}

.card {
  width: min(22rem, 100%);
  display: grid;
  gap: 10px;
  justify-items: center;
  padding: 18px 18px 16px;
  border: 3px solid var(--line);
  border-radius: 28px;
  background: linear-gradient(180deg, #fffdf8 0%, #f8ebd5 100%);
  box-shadow: var(--bevel-wood);
  text-align: center;
}

.scene-svg {
  width: min(12rem, 70vw);
  height: auto;
}

.title,
.tip,
.goal {
  margin: 0;
}

.title {
  font-size: 1.35rem;
  font-weight: 900;
  color: var(--ink);
}

.tip {
  font-size: 1.02rem;
  font-weight: 750;
  line-height: 1.5;
  color: #5b3f26;
}

.goal {
  padding: 3px 12px;
  border: 2px dashed rgba(42, 157, 143, 0.5);
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 800;
  color: var(--teal-dark);
}

.rest,
.unlock {
  width: 100%;
  min-height: 54px;
  padding: 8px 16px 10px;
  border: 2.5px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: var(--bevel-teal);
  font-size: 1.12rem;
  font-weight: 900;
}

.rest:active,
.unlock:active:not(:disabled) {
  transform: translateY(2px);
}

.unlock {
  min-height: 46px;
  font-size: 1rem;
  background: linear-gradient(180deg, #f6c453 0%, #e2a63a 100%);
  color: var(--ink);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.5),
    0 4px 0 #a8742a;
}

.unlock:disabled {
  background: linear-gradient(180deg, #efe1c4 0%, #e2d0ad 100%);
  color: rgba(59, 42, 26, 0.55);
  box-shadow: none;
}

.parent-link {
  min-height: 40px;
  padding: 4px 10px;
  border: none;
  background: none;
  color: var(--muted);
  font-size: 0.9rem;
  font-weight: 750;
  text-decoration: underline dotted;
  text-underline-offset: 3px;
}

.parent-box {
  width: 100%;
  display: grid;
  gap: 8px;
}

.parent-lock {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 10px;
  border: 2px dashed rgba(184, 75, 48, 0.45);
  border-radius: 14px;
  background: #fffdf8;
  font-size: 0.96rem;
  font-weight: 800;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.lock-input {
  width: 4.2em;
  min-height: 36px;
  padding: 3px 6px;
  border: 2.2px solid var(--line);
  border-radius: 10px;
  background: #fff9ef;
  font: inherit;
  font-weight: 900;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
