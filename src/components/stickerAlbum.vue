<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  STICKER_IDS,
  STICKER_NAME,
  STICKER_POOL_SIZE,
  stickerUrl,
  type StickerCounts,
  type StickerId,
} from '../logic/stickerPool'

const props = defineProps<{
  unlocked: readonly StickerId[]
  counts?: StickerCounts
}>()

const emit = defineEmits<{
  close: []
  tap: [name: string]
}>()

const unlockedSet = computed(() => new Set<StickerId>(props.unlocked))
const allCollected = computed(() => props.unlocked.length >= STICKER_POOL_SIZE)
const activeId = ref<StickerId | ''>('')

function countOf(id: StickerId): number {
  if (!unlockedSet.value.has(id)) return 0
  return Math.max(1, props.counts?.[id] ?? 1)
}

const activeText = computed(() => {
  if (!activeId.value) return ''
  const name = STICKER_NAME[activeId.value]
  const count = countOf(activeId.value)
  return count >= 2 ? `${name} · 已收集 ${count} 次` : name
})

function tapTile(id: StickerId) {
  if (!unlockedSet.value.has(id)) return
  emit('tap', STICKER_NAME[id])
  activeId.value = ''
  requestAnimationFrame(() => {
    activeId.value = id
  })
}
</script>

<template>
  <div
    class="backdrop"
    data-sticker-album
    role="dialog"
    aria-modal="true"
    aria-label="贴纸册"
    @click.self="emit('close')"
  >
    <section class="album">
      <header class="album-head">
        <div class="title-group">
          <h2 class="title">我的贴纸册</h2>
          <span class="count">{{ unlocked.length }} / {{ STICKER_POOL_SIZE }}</span>
        </div>
        <button
          type="button"
          class="close-btn"
          data-album-close
          aria-label="关闭贴纸册"
          @click="emit('close')"
        >
          关闭
        </button>
      </header>

      <p v-if="allCollected" class="all-banner" data-album-complete>🎉 25 款全集齐！继续练习给贴纸升金星</p>

      <p v-if="activeId" class="picked-name" aria-live="polite">{{ activeText }}</p>
      <p v-else class="picked-name hint">每做完 10 题送 1 张不重复贴纸</p>

      <div class="grid">
        <button
          v-for="id in STICKER_IDS"
          :key="id"
          type="button"
          class="slot"
          :class="{
            open: unlockedSet.has(id),
            gold: countOf(id) >= 2,
            locked: !unlockedSet.has(id),
            bounce: activeId === id,
          }"
          :data-album-slot="id"
          :data-unlocked="unlockedSet.has(id) ? 'true' : 'false'"
          :data-count="countOf(id)"
          :disabled="!unlockedSet.has(id)"
          :aria-label="
            unlockedSet.has(id)
              ? countOf(id) >= 2
                ? `${STICKER_NAME[id]}，已收集 ${countOf(id)} 次`
                : STICKER_NAME[id]
              : '未收集贴纸'
          "
          @click="tapTile(id)"
        >
          <img
            v-if="unlockedSet.has(id)"
            class="thumb"
            :src="stickerUrl(id)"
            :alt="STICKER_NAME[id]"
            width="46"
            height="46"
          />
          <span v-else class="mystery" aria-hidden="true">?</span>
          <span v-if="countOf(id) >= 2" class="dup-badge" data-sticker-count> ×{{ countOf(id) }} </span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgba(42, 28, 16, 0.46);
  backdrop-filter: blur(3px);
}

.album {
  width: min(25rem, 100%);
  max-height: min(90dvh, 38rem);
  overflow: auto;
  display: grid;
  gap: 10px;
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

.album-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  margin: 0;
  font-size: 1.3rem;
  font-weight: 800;
}

.count {
  padding: 2px 10px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #ffe8b8;
  font-size: 0.9rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.all-banner {
  margin: 0;
  padding: 6px 12px;
  border: 2px solid #c67635;
  border-radius: 14px;
  background: linear-gradient(180deg, #fff5c8 0%, #fde091 100%);
  text-align: center;
  font-size: 0.88rem;
  font-weight: 900;
  color: #6b3d12;
}

.close-btn {
  min-height: 42px;
  padding: 4px 14px 6px;
  border: 2.5px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f4dfc0 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #9f7952;
  font-size: 0.95rem;
  font-weight: 800;
}

.close-btn:active {
  transform: translateY(2px);
}

.picked-name {
  margin: 0;
  min-height: 1.4em;
  text-align: center;
  font-size: 0.96rem;
  font-weight: 800;
  color: var(--teal-dark);
}

.picked-name.hint {
  color: var(--muted);
  font-size: 0.88rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 7px;
  padding: 8px;
  border: 2.5px solid rgba(59, 42, 26, 0.45);
  border-radius: 20px;
  background: rgba(224, 192, 145, 0.42);
  box-shadow: inset 0 3px 6px rgba(59, 42, 26, 0.14);
}

.slot {
  position: relative;
  aspect-ratio: 1;
  min-height: 52px;
  padding: 4px;
  display: grid;
  place-items: center;
  border-radius: 15px;
}

.slot.open {
  border: 2.4px solid var(--line);
  background: radial-gradient(circle at 50% 35%, #fffef9 0%, #fce6bc 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #b3874f;
}

.slot.open.gold {
  border-color: #c67635;
  background: radial-gradient(circle at 50% 30%, #fffef4 0%, #ffe399 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 0 0 1.5px rgba(244, 162, 97, 0.45),
    0 3px 0 #b37126;
}

.slot.open:active {
  transform: translateY(2px);
}

.slot.locked {
  border: 2px dashed rgba(94, 68, 44, 0.38);
  background: rgba(255, 250, 240, 0.46);
  color: rgba(94, 68, 44, 0.42);
}

.thumb {
  width: 100%;
  height: 100%;
  max-width: 46px;
  max-height: 46px;
  display: block;
}

.mystery {
  font-size: 1.25rem;
  font-weight: 800;
}

.dup-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  padding: 0 5px;
  border: 1.8px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe27a 0%, #f4a261 100%);
  color: var(--ink);
  font-size: 0.68rem;
  font-weight: 900;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
}

.slot.bounce .thumb {
  animation: pop-bounce 0.42s cubic-bezier(0.22, 1.35, 0.36, 1);
}

@keyframes pop-bounce {
  0% {
    transform: scale(0.8);
  }
  55% {
    transform: scale(1.18) rotate(-5deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
  }
}
</style>
