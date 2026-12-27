<script setup lang="ts">
import { computed, ref } from 'vue'
import type { LearningReport } from '../logic/learningState'

const props = defineProps<{
  report: LearningReport
  adaptiveEnabled: boolean
}>()

const expanded = ref(false)
const DEFAULT_VISIBLE = 4

const visiblePlays = computed(() =>
  expanded.value ? props.report.plays : props.report.plays.slice(0, DEFAULT_VISIBLE),
)
const hiddenCount = computed(() => Math.max(0, props.report.plays.length - DEFAULT_VISIBLE))
</script>

<template>
  <div class="report" data-learning-report>
    <p v-if="report.totalRounds === 0" class="empty" data-report-empty>
      近 {{ report.windowDays }} 天还没有完成记录，做完 1 轮后这里会汇总正确率与常错题型。
      <span v-if="report.pendingMissedTotal > 0" class="empty-missed">
        （当前还有 {{ report.pendingMissedTotal }} 道错题等待重出复习）
      </span>
    </p>

    <template v-else>
      <div class="summary-grid" data-report-summary>
        <div class="metric">
          <span class="metric-val" data-report-rounds>{{ report.totalRounds }} 轮</span>
          <span class="metric-sub">活跃 {{ report.activeDays }}/{{ report.windowDays }} 天</span>
        </div>
        <div class="metric">
          <span class="metric-val accent" data-report-accuracy>{{ report.accuracy }}%</span>
          <span class="metric-sub">首次正确 {{ report.totalFirstTry }}/{{ report.totalQuestions }}</span>
        </div>
        <div class="metric">
          <span class="metric-val" data-report-missed>{{ report.pendingMissedTotal }} 题</span>
          <span class="metric-sub">错题自动重出</span>
        </div>
      </div>

      <div class="mistakes-box" data-report-mistakes>
        <span class="sub-title">常错题型</span>
        <div v-if="report.topMistakes.length > 0" class="mistake-tags">
          <span
            v-for="item in report.topMistakes"
            :key="item.tag"
            class="mistake-tag"
            data-mistake-tag
          >
            {{ item.tag }} <b>×{{ item.count }}</b>
          </span>
        </div>
        <p v-else class="perfect-note" data-report-perfect>🌟 近 {{ report.windowDays }} 天零错题，掌握得很稳！</p>
      </div>

      <ul class="play-list" data-report-plays>
        <li v-for="row in visiblePlays" :key="row.kind" class="play-row" :data-report-play="row.kind">
          <div class="play-top">
            <span class="play-name">
              <span class="emoji" aria-hidden="true">{{ row.emoji }}</span>
              <span>{{ row.title }}</span>
              <span
                class="lvl"
                :class="`lvl-${row.level}`"
                :data-report-level="row.level"
                :title="adaptiveEnabled ? '当前自适应难度' : '已固定标准难度'"
              >
                {{ row.levelLabel }}
              </span>
            </span>
            <span class="play-nums">
              <span class="rounds">{{ row.rounds }} 轮</span>
              <span class="acc">{{ row.accuracy }}%</span>
            </span>
          </div>
          <div class="bar-track" aria-hidden="true">
            <div class="bar-fill" :style="{ width: `${row.accuracy}%` }" />
          </div>
          <div v-if="row.topMistake || row.missedCount > 0" class="play-foot">
            <span v-if="row.topMistake" class="foot-mistake">
              最常错：{{ row.topMistake }}（{{ row.topMistakeCount }}次）
            </span>
            <span v-if="row.missedCount > 0" class="foot-missed">
              待重出 {{ row.missedCount }} 题
            </span>
          </div>
        </li>
      </ul>

      <button
        v-if="hiddenCount > 0"
        type="button"
        class="more-btn"
        data-report-toggle-more
        @click="expanded = !expanded"
      >
        {{ expanded ? '收起部分玩法' : `展开其余 ${hiddenCount} 个玩法` }}
      </button>
    </template>
  </div>
</template>

<style scoped>
.report {
  display: grid;
  gap: 10px;
  padding: 12px;
  border: 2.5px solid var(--line);
  border-radius: 20px;
  background: linear-gradient(180deg, #fffdf9 0%, #f8ebd5 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #b18b62;
}

.empty,
.perfect-note {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  line-height: 1.45;
  color: var(--muted);
}

.empty-missed {
  color: #8f4f22;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.metric {
  display: grid;
  gap: 2px;
  padding: 8px 6px;
  border: 2px solid rgba(59, 42, 26, 0.22);
  border-radius: 14px;
  background: #fffdf8;
  text-align: center;
}

.metric-val {
  font-size: 1.1rem;
  font-weight: 900;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.metric-val.accent {
  color: var(--teal-dark);
}

.metric-sub {
  font-size: 0.76rem;
  font-weight: 700;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.mistakes-box {
  display: grid;
  gap: 6px;
}

.sub-title {
  font-size: 0.84rem;
  font-weight: 800;
  color: #5b3f26;
}

.mistake-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mistake-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border: 2px solid rgba(184, 75, 48, 0.35);
  border-radius: 999px;
  background: #fff5ef;
  font-size: 0.84rem;
  font-weight: 750;
  color: var(--coral-dark);
}

.mistake-tag b {
  font-weight: 900;
  font-variant-numeric: tabular-nums;
}

.perfect-note {
  color: var(--teal-dark);
}

.play-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

.play-row {
  display: grid;
  gap: 5px;
  padding: 8px 10px;
  border: 2px solid rgba(59, 42, 26, 0.18);
  border-radius: 14px;
  background: rgba(255, 253, 248, 0.88);
}

.play-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.play-name {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.94rem;
  font-weight: 850;
  color: var(--ink);
}

.lvl {
  padding: 1px 7px;
  border-radius: 999px;
  border: 1.5px solid rgba(59, 42, 26, 0.25);
  font-size: 0.74rem;
  font-weight: 850;
}

.lvl-1 {
  background: #eaf7ee;
  color: #2b6f44;
}

.lvl-2 {
  background: #f6ebd6;
  color: #6b4e2f;
}

.lvl-3 {
  background: #fff1cc;
  color: #9e5a08;
  border-color: rgba(198, 118, 53, 0.55);
}

.play-nums {
  display: inline-flex;
  align-items: baseline;
  gap: 8px;
  font-variant-numeric: tabular-nums;
}

.rounds {
  font-size: 0.84rem;
  font-weight: 750;
  color: var(--muted);
}

.acc {
  font-size: 0.96rem;
  font-weight: 900;
  color: var(--teal-dark);
}

.bar-track {
  height: 7px;
  border-radius: 999px;
  background: rgba(59, 42, 26, 0.1);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #3bb8a8 0%, #2a9d8f 100%);
}

.play-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 700;
}

.foot-mistake {
  color: var(--coral-dark);
}

.foot-missed {
  color: #7d6249;
}

.more-btn {
  min-height: 40px;
  padding: 6px 12px;
  border: 2px dashed rgba(59, 42, 26, 0.32);
  border-radius: 12px;
  background: rgba(255, 253, 248, 0.7);
  color: #5b3f26;
  font-size: 0.88rem;
  font-weight: 800;
}
</style>
