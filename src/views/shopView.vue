<script setup lang="ts">
import { computed } from 'vue'
import progressLabel from '../components/progressLabel.vue'
import shopStage from '../components/shopStage.vue'
import { currentShopProblem, type ShopPlay } from '../logic/shopMove'
import { SHOP_COINS, SHOP_MAX_TRAY, type ShopCoin, type ShopFilter } from '../logic/shopProblem'

const props = defineProps<{
  play: ShopPlay
  filter?: ShopFilter
}>()

const emit = defineEmits<{
  addCoin: [coin: ShopCoin]
  removeCoin: [idx: number]
  clear: []
  hint: []
  speak: []
  filter: [value: ShopFilter]
  confirm: []
}>()

const filters: { id: ShopFilter; label: string }[] = [
  { id: 'mix', label: '混合' },
  { id: 'pay', label: '付钱' },
  { id: 'change', label: '找零' },
]

const effectiveFilter = computed<ShopFilter>(() => props.filter ?? 'mix')
const problem = computed(() => currentShopProblem(props.play))
const ready = computed(
  () => props.play.tray.length > 0 && !props.play.moving && !props.play.locked && !props.play.settled,
)
const disabled = computed(() => props.play.moving || props.play.locked || props.play.settled)
</script>

<template>
  <section class="shop-view" data-shop-view>
    <progress-label :index="play.index" :total="play.problems.length" />

    <shop-stage :play="play" @remove="emit('removeCoin', $event)" @speak="emit('speak')" />

    <div class="tool-row">
      <button type="button" class="tool-btn" data-shop-hint :disabled="disabled" @click="emit('hint')">
        <span>{{ play.showHint ? '隐藏托盘总额' : '数一数已放多少' }}</span>
      </button>
      <button
        type="button"
        class="tool-btn"
        data-shop-clear
        :disabled="disabled || play.tray.length === 0"
        @click="emit('clear')"
      >
        <span>清空托盘</span>
      </button>
      <button
        type="button"
        class="speak-btn"
        data-shop-speak
        aria-label="朗读小卖部题目"
        @click="emit('speak')"
      >
        <svg class="speak-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M4 9.5h4l5-4.5v14l-5-4.5H4z"
            fill="#f4a261"
            stroke="#3b2a1a"
            stroke-width="2"
            stroke-linejoin="round"
          />
          <path
            d="M16.5 8.5a4.5 4.5 0 0 1 0 7M19 6a8 8 0 0 1 0 12"
            fill="none"
            stroke="#3b2a1a"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <div class="seg-group" role="group" aria-label="小卖部题型">
        <button
          v-for="item in filters"
          :key="item.id"
          type="button"
          class="seg-btn"
          :class="{ on: effectiveFilter === item.id }"
          :data-shop-filter="item.id"
          :disabled="disabled"
          @click="emit('filter', item.id)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <div class="coin-deck" data-shop-coins>
      <button
        v-for="coin in SHOP_COINS"
        :key="coin"
        type="button"
        class="coin-btn"
        :data-shop-coin="coin"
        :disabled="disabled || play.tray.length >= SHOP_MAX_TRAY"
        @click="emit('addCoin', coin)"
      >
        <span class="coin-face">+{{ coin }}元</span>
        <span class="coin-sub">{{ coin === 10 ? '纸币' : '硬币' }}</span>
      </button>
    </div>

    <button
      type="button"
      class="confirm-btn"
      :class="{ ready }"
      data-shop-confirm
      :data-ready="ready ? 'true' : 'false'"
      :disabled="!ready"
      @click="emit('confirm')"
    >
      <span>{{ problem.kind === 'change' ? '给找零！' : '付钱！' }}</span>
    </button>
  </section>
</template>

<style scoped>
.shop-view {
  display: grid;
  gap: 10px;
}

.tool-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 7px;
}

.tool-btn {
  min-height: 40px;
  padding: 5px 13px 6px;
  border: 2.3px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2.5px 0 #9f7952;
  font-size: 0.88rem;
  font-weight: 800;
}

.tool-btn:disabled {
  opacity: 0.55;
}

.speak-btn {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 2.3px solid var(--line);
  border-radius: 50%;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 2.5px 0 #9f7952;
}

.speak-btn:active {
  transform: translateY(2px);
}

.speak-icon {
  width: 19px;
  height: 19px;
}

.seg-group {
  display: inline-flex;
  padding: 3px;
  gap: 3px;
  border: 2.3px solid var(--line);
  border-radius: 999px;
  background: rgba(232, 207, 169, 0.65);
  box-shadow: inset 0 2px 3px rgba(59, 42, 26, 0.12);
}

.seg-btn {
  min-height: 32px;
  padding: 2px 9px 3px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  font-size: 0.83rem;
  font-weight: 800;
  color: #5b3f26;
}

.seg-btn.on {
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: 0 2px 0 #185e55;
}

.coin-deck {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.coin-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 76px;
  padding: 8px 6px 10px;
  border: 2.6px solid var(--line);
  border-radius: 20px;
  background: linear-gradient(180deg, #fff4bf 0%, #f4c24f 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.72),
    0 4px 0 #9f7024;
  font-variant-numeric: tabular-nums;
}

.coin-btn[data-shop-coin='5'] {
  background: linear-gradient(180deg, #ffd7b5 0%, #f19655 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.7),
    0 4px 0 #9b5121;
}

.coin-btn[data-shop-coin='10'] {
  background: linear-gradient(180deg, #98ece1 0%, #37b4a5 100%);
  color: #fffdf8;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 4px 0 #1c6b61;
}

.coin-btn:active:not(:disabled) {
  transform: translateY(3px);
}

.coin-face {
  font-size: 1.45rem;
  font-weight: 900;
  line-height: 1.05;
}

.coin-sub {
  font-size: 0.78rem;
  font-weight: 800;
  opacity: 0.85;
}

.confirm-btn {
  position: relative;
  min-height: 62px;
  padding: 8px 24px 10px;
  border: 2.8px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #a2d4cd 0%, #89bfb7 100%);
  color: rgba(255, 253, 248, 0.9);
  font-size: 1.6rem;
  font-weight: 900;
  letter-spacing: 0.05em;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.35),
    0 3px 0 rgba(59, 42, 26, 0.28);
}

.confirm-btn.ready {
  background: linear-gradient(180deg, #3ec4b3 0%, #249183 100%);
  color: #fffdf8;
  box-shadow:
    inset 0 2.5px 0 rgba(255, 255, 255, 0.48),
    0 5px 0 #165950,
    0 0 0 4px #fffdf8,
    0 0 0 7px #f4a261;
}

.confirm-btn:active:not(:disabled) {
  transform: translateY(3px);
}

@media (max-height: 680px) {
  .shop-view {
    gap: 6px;
  }

  .tool-btn {
    min-height: 34px;
    font-size: 0.84rem;
  }

  .coin-btn {
    min-height: 60px;
    padding: 6px 4px 8px;
    border-radius: 16px;
  }

  .coin-face {
    font-size: 1.25rem;
  }

  .confirm-btn {
    min-height: 50px;
    font-size: 1.38rem;
  }
}

@media (min-width: 760px) and (orientation: landscape) {
  .shop-view {
    grid-template-columns: minmax(0, 1.18fr) minmax(0, 0.92fr);
    align-items: center;
    gap: 12px 22px;
  }

  .shop-view > :first-child {
    grid-column: 1 / -1;
  }

  .shop-view > :deep(.shop-stage) {
    grid-column: 1;
    grid-row: 2 / span 3;
  }

  .tool-row,
  .coin-deck,
  .confirm-btn {
    grid-column: 2;
  }
}
</style>
