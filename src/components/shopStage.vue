<script setup lang="ts">
import { computed } from 'vue'
import { currentShopProblem, trayTotal, type ShopPlay } from '../logic/shopMove'
import { shopItemOf } from '../logic/shopProblem'

const props = defineProps<{
  play: ShopPlay
}>()

const emit = defineEmits<{
  remove: [idx: number]
  speak: []
}>()

const problem = computed(() => currentShopProblem(props.play))
const itemSpec = computed(() => shopItemOf(problem.value.item))
const total = computed(() => trayTotal(props.play))
const revealing = computed(() => props.play.motion !== 'idle')
</script>

<template>
  <div
    class="shop-stage"
    data-shop
    :data-kind="problem.kind"
    :data-motion="play.motion"
    :data-target="problem.target"
  >
    <!-- 森林小卖部彩色遮阳棚 -->
    <div class="awning" aria-hidden="true">
      <span v-for="n in 8" :key="n" class="stripe" :class="{ alt: n % 2 === 0 }" />
    </div>

    <!-- 货架商品与价签 / 客人递出的纸币 -->
    <div class="shelf-row">
      <button
        type="button"
        class="goods-card"
        :class="{ cheer: play.motion === 'cheer' }"
        aria-label="点按朗读小卖部题目"
        @click="emit('speak')"
      >
        <span class="goods-emoji" aria-hidden="true">{{ itemSpec.emoji }}</span>
        <div class="goods-info">
          <span class="goods-name">{{ itemSpec.name }}</span>
          <span class="price-tag" data-shop-price>¥{{ problem.price }}</span>
        </div>
      </button>

      <div v-if="problem.kind === 'change'" class="paid-card" data-shop-paid>
        <span class="paid-caption">客人付了</span>
        <div class="banknote" :data-value="problem.paid">
          <span>¥{{ problem.paid }}</span>
        </div>
      </div>
      <div v-else class="mode-badge" data-shop-mode="pay">
        <span>请付钱</span>
      </div>
    </div>

    <!-- 铜盘硬币托盘 -->
    <div
      class="tray"
      :class="{
        shake: play.motion === 'short' || play.motion === 'over',
        cheer: play.motion === 'cheer',
      }"
      data-shop-tray
      :data-sum="total"
    >
      <div class="tray-head">
        <span class="tray-label">
          {{ problem.kind === 'change' ? '找零托盘（点硬币可拿走）' : '付钱托盘（点硬币可拿走）' }}
        </span>
        <span
          v-if="play.showHint || revealing"
          class="tray-sum"
          :class="{
            short: play.motion === 'short',
            over: play.motion === 'over',
            ok: play.motion === 'cheer',
          }"
          data-shop-tray-sum
        >
          ¥{{ total }}
          <template v-if="play.motion === 'short'"> · 少了</template>
          <template v-else-if="play.motion === 'over'"> · 多了</template>
        </span>
      </div>

      <div class="coin-slots">
        <button
          v-for="(coin, idx) in play.tray"
          :key="`tc-${idx}-${coin}`"
          type="button"
          class="tray-coin"
          :data-coin="coin"
          :data-tray-coin="idx"
          :disabled="play.moving || play.locked"
          :aria-label="`取走 ${coin} 元`"
          @click="emit('remove', idx)"
        >
          <span>{{ coin }}</span>
          <small>元</small>
        </button>
        <p v-if="play.tray.length === 0" class="tray-empty">点下方硬币放进来</p>
      </div>
    </div>

    <!-- 零文字对错徽章 -->
    <div v-if="play.motion === 'cheer'" class="badge ok" data-shop-feedback="correct" aria-hidden="true">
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
      v-else-if="play.motion === 'short' || play.motion === 'over'"
      class="badge retry"
      :data-shop-feedback="play.motion"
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
.shop-stage {
  position: relative;
  overflow: hidden;
  display: grid;
  gap: 10px;
  padding: 24px 12px 12px;
  border: 2.6px solid var(--line);
  border-radius: 26px;
  background: linear-gradient(180deg, #fffaf1 0%, #f3dcb8 100%);
  box-shadow: var(--bevel-wood);
}

.awning {
  position: absolute;
  inset: 0 0 auto 0;
  height: 18px;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  border-bottom: 2.2px solid var(--line);
}

.stripe {
  background: #e76f51;
}

.stripe.alt {
  background: #fff6e5;
}

.shelf-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.goods-card {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  border: 2.4px solid var(--line);
  border-radius: 20px;
  background: linear-gradient(180deg, #fffefb 0%, #f8ead3 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #b18b62;
  text-align: left;
}

.goods-card:active {
  transform: translateY(2px);
}

.goods-card.cheer {
  animation: goods-hop 0.45s ease;
}

.goods-emoji {
  font-size: 2.3rem;
  line-height: 1;
}

.goods-info {
  display: grid;
  gap: 2px;
}

.goods-name {
  font-size: 0.9rem;
  font-weight: 800;
  color: #6b4c30;
}

.price-tag {
  display: inline-block;
  width: fit-content;
  padding: 2px 10px 3px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: linear-gradient(180deg, #ffe7a1 0%, #f6c453 100%);
  font-size: 1.25rem;
  font-weight: 900;
  color: #3b2a1a;
  font-variant-numeric: tabular-nums;
}

.paid-card {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 6px 10px 8px;
  border: 2.4px solid var(--line);
  border-radius: 18px;
  background: #eefaf7;
}

.paid-caption {
  font-size: 0.78rem;
  font-weight: 800;
  color: #165e55;
}

.banknote {
  padding: 4px 12px 5px;
  border: 2.2px solid var(--line);
  border-radius: 10px;
  background: linear-gradient(180deg, #68d6c8 0%, #2a9d8f 100%);
  color: #fffdf8;
  font-size: 1.18rem;
  font-weight: 900;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.45),
    0 2px 0 #165e55;
  font-variant-numeric: tabular-nums;
}

.banknote[data-value='20'] {
  background: linear-gradient(180deg, #f8b377 0%, #e07a3b 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.45),
    0 2px 0 #914718;
}

.mode-badge {
  padding: 8px 14px;
  border: 2.4px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #dff8f2 0%, #b5eae0 100%);
  font-size: 1rem;
  font-weight: 900;
  color: #15594f;
}

.tray {
  display: grid;
  gap: 7px;
  padding: 10px 10px 12px;
  border: 2.5px solid var(--line);
  border-radius: 20px;
  background: linear-gradient(180deg, #ecd2a9 0%, #dfbc89 100%);
  box-shadow: inset 0 3px 6px rgba(59, 42, 26, 0.18);
}

.tray.cheer {
  border-color: #1e7c70;
  box-shadow: inset 0 0 0 2px #9ff0e3;
}

.tray.shake {
  animation: tray-shake 0.34s ease;
}

.tray-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.tray-label {
  font-size: 0.82rem;
  font-weight: 800;
  color: #5b3f26;
}

.tray-sum {
  padding: 2px 9px 3px;
  border: 2px solid var(--line);
  border-radius: 999px;
  background: #fffdf8;
  font-size: 0.86rem;
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}

.tray-sum.ok {
  background: #2a9d8f;
  color: #fffdf8;
}

.tray-sum.short,
.tray-sum.over {
  background: #ffe3d6;
  color: #9e3116;
}

.coin-slots {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  min-height: 52px;
}

.tray-empty {
  margin: 0 auto;
  font-size: 0.9rem;
  font-weight: 750;
  color: rgba(59, 42, 26, 0.52);
}

.tray-coin {
  display: inline-flex;
  align-items: baseline;
  justify-content: center;
  gap: 1px;
  min-width: 46px;
  height: 46px;
  padding: 0 6px;
  border: 2.3px solid var(--line);
  border-radius: 50%;
  background: linear-gradient(180deg, #fff5c4 0%, #f4c24f 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.7),
    0 3px 0 #9f7024;
  font-size: 1.08rem;
  font-weight: 900;
  color: #3b2a1a;
  font-variant-numeric: tabular-nums;
}

.tray-coin[data-coin='5'] {
  background: linear-gradient(180deg, #ffd6b5 0%, #f19655 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.7),
    0 3px 0 #9b5121;
}

.tray-coin[data-coin='10'] {
  border-radius: 14px;
  min-width: 58px;
  height: 42px;
  background: linear-gradient(180deg, #98ece1 0%, #37b4a5 100%);
  color: #fffdf8;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.55),
    0 3px 0 #1c6b61;
}

.tray-coin small {
  font-size: 0.68rem;
  font-weight: 800;
}

.badge {
  position: absolute;
  top: 22px;
  right: 10px;
  width: 40px;
  height: 40px;
  pointer-events: none;
  filter: drop-shadow(0 3px 0 rgba(59, 42, 26, 0.28));
}

@keyframes goods-hop {
  45% {
    transform: translateY(-6px);
  }
}

@keyframes tray-shake {
  25% {
    transform: translateX(-6px);
  }
  75% {
    transform: translateX(6px);
  }
}

@media (max-height: 680px) {
  .shop-stage {
    gap: 6px;
    padding: 20px 10px 9px;
    border-radius: 20px;
  }

  .awning {
    height: 14px;
  }

  .goods-emoji {
    font-size: 1.9rem;
  }

  .price-tag {
    font-size: 1.08rem;
  }

  .coin-slots {
    min-height: 44px;
  }

  .tray-coin {
    min-width: 40px;
    height: 40px;
    font-size: 0.96rem;
  }

  .tray-coin[data-coin='10'] {
    min-width: 50px;
    height: 36px;
  }
}
</style>
