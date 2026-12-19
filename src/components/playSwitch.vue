<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { PLAY_GROUPS, playOptionOf, type PlayKind } from '../logic/playKind'

const props = defineProps<{
  value: PlayKind
  progressMap?: Partial<Record<PlayKind, number>>
}>()

const emit = defineEmits<{
  change: [value: PlayKind]
}>()

const open = ref(false)
const current = computed(() => playOptionOf(props.value))

function toggleOpen() {
  open.value = !open.value
}

function close() {
  open.value = false
}

function pick(kind: PlayKind) {
  open.value = false
  emit('change', kind)
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopImmediatePropagation()
    close()
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown, true)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown, true)
})
</script>

<template>
  <div class="wrap">
    <button
      type="button"
      class="play"
      data-play-switch
      :data-current-play="value"
      aria-label="玩法"
      aria-haspopup="dialog"
      :aria-expanded="open"
      @click="toggleOpen"
    >
      <span class="current-label">{{ current.label }}</span>
      <svg class="caret" :class="{ open }" viewBox="0 0 20 20" aria-hidden="true">
        <path
          d="M5.5 7.5 L10 12.5 L14.5 7.5"
          fill="none"
          stroke="#3b2a1a"
          stroke-width="2.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <div
      v-if="open"
      class="backdrop"
      data-play-picker
      role="dialog"
      aria-modal="true"
      aria-label="选择玩法"
      @click.self="close"
    >
      <section class="sheet">
        <header class="sheet-head">
          <div class="head-text">
            <h2 class="title">选一个玩法</h2>
            <span class="sub">12 个木玩小游戏 · 进度各自保存</span>
          </div>
          <button
            type="button"
            class="close-btn"
            data-play-picker-close
            aria-label="关闭玩法列表"
            @click="close"
          >
            关闭
          </button>
        </header>

        <div class="groups">
          <section
            v-for="group in PLAY_GROUPS"
            :key="group.id"
            class="group"
            :data-play-group="group.id"
          >
            <header class="group-head">
              <h3 class="group-title">{{ group.title }}</h3>
              <span class="group-sub">{{ group.subtitle }}</span>
            </header>

            <div class="card-grid">
              <button
                v-for="item in group.items"
                :key="item.id"
                type="button"
                class="play-card"
                :class="{ active: item.id === value }"
                :data-play-option="item.id"
                :aria-pressed="item.id === value"
                @click="pick(item.id)"
              >
                <span class="card-emoji" aria-hidden="true">{{ item.emoji }}</span>
                <span class="card-title">{{ item.title }}</span>
                <span class="card-desc">{{ item.desc }}</span>
                <span
                  v-if="progressMap?.[item.id]"
                  class="prog-badge"
                  :data-play-progress="item.id"
                >
                  第 {{ progressMap[item.id] }} 题
                </span>
              </button>
            </div>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
}

.play {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 52px;
  min-width: 9.8rem;
  padding: 6px 14px 8px 16px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    inset 0 -2px 0 #e5caa3,
    0 4px 0 #9f7952,
    0 6px 12px rgba(59, 42, 26, 0.1);
  font-size: 1.08rem;
  font-weight: 800;
  color: inherit;
  cursor: pointer;
}

.play:active {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2px 0 #9f7952;
}

.current-label {
  white-space: nowrap;
}

.caret {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
  transition: transform 0.18s ease;
}

.caret.open {
  transform: rotate(180deg);
}

.backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 14px;
  background: rgba(42, 28, 16, 0.48);
  backdrop-filter: blur(3px);
}

.sheet {
  width: min(30rem, 100%);
  max-height: min(90dvh, 42rem);
  overflow: auto;
  display: grid;
  gap: 12px;
  padding: 14px 14px 16px;
  border: 3px solid var(--line);
  border-radius: 28px;
  background:
    repeating-linear-gradient(
      180deg,
      rgba(184, 136, 82, 0.07) 0px,
      rgba(184, 136, 82, 0.07) 2px,
      transparent 2px,
      transparent 16px
    ),
    linear-gradient(180deg, #fffdf7 0%, #f5e1bf 100%);
  box-shadow:
    inset 0 3px 0 #ffffff,
    0 7px 0 #8f6338,
    0 18px 36px rgba(36, 22, 10, 0.35);
}

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.head-text {
  display: grid;
  gap: 1px;
}

.title {
  margin: 0;
  font-size: 1.24rem;
  font-weight: 900;
}

.sub {
  font-size: 0.82rem;
  font-weight: 700;
  color: var(--muted);
}

.close-btn {
  min-height: 40px;
  padding: 4px 14px 6px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f4dfc0 100%);
  box-shadow: inset 0 2px 0 #ffffff, 0 3px 0 #9f7952;
  font-size: 0.94rem;
  font-weight: 800;
}

.close-btn:active {
  transform: translateY(2px);
}

.groups {
  display: grid;
  gap: 12px;
}

.group {
  display: grid;
  gap: 7px;
  padding: 10px 10px 11px;
  border: 2px solid rgba(59, 42, 26, 0.25);
  border-radius: 20px;
  background: rgba(255, 250, 240, 0.56);
}

.group-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 0 4px;
}

.group-title {
  margin: 0;
  font-size: 0.96rem;
  font-weight: 900;
  color: #5b3f26;
}

.group-sub {
  font-size: 0.78rem;
  font-weight: 750;
  color: var(--muted);
}

.card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.play-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 76px;
  padding: 8px 6px 9px;
  border: 2.4px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #fffefb 0%, #f7e6cc 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #a37b50;
  text-align: center;
}

.play-card:active {
  transform: translateY(2px);
}

.play-card.active {
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: var(--bevel-teal);
}

.card-emoji {
  font-size: 1.5rem;
  line-height: 1.1;
}

.card-title {
  font-size: 0.95rem;
  font-weight: 900;
  line-height: 1.15;
}

.card-desc {
  font-size: 0.72rem;
  font-weight: 750;
  opacity: 0.78;
}

.prog-badge {
  position: absolute;
  top: -7px;
  right: -4px;
  padding: 1px 6px;
  border: 1.8px solid var(--line);
  border-radius: 999px;
  background: #f6c453;
  color: var(--ink);
  font-size: 0.68rem;
  font-weight: 900;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 360px) {
  .card-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-height: 680px) {
  .play {
    min-height: 44px;
    font-size: 0.98rem;
  }
}
</style>
