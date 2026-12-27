<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import learningReport from '../components/learningReport.vue'
import versionRow from '../components/versionRow.vue'
import type { VersionGroup } from '../logic/appVersion'
import { DAILY_LIMIT_CHOICES, type DailyLimit } from '../logic/dailyPlay'
import type { InstallKind } from '../logic/installPrompt'
import type { LearningReport } from '../logic/learningState'
import { parentLockPassed, rollParentLock as rollLock } from '../logic/parentLock'

const props = defineProps<{
  storageMessage: string
  resetConfirming: boolean
  buildVersion: string
  pending: VersionGroup[]
  history: VersionGroup[]
  updating: boolean
  showInstall: boolean
  installKind: InstallKind
  installGuide: string
  installBusy: boolean
  soundEnabled?: boolean
  calmMotion?: boolean
  adaptiveEnabled?: boolean
  dailyLimit?: DailyLimit
  todayRounds?: number
  learningReport?: LearningReport
}>()

const emit = defineEmits<{
  close: []
  sound: [enabled: boolean]
  motion: [calm: boolean]
  adaptive: [enabled: boolean]
  dailyLimit: [limit: DailyLimit | null]
  resetAsk: []
  resetCancel: []
  resetConfirm: []
  update: []
  install: []
}>()

const lockA = ref(7)
const lockB = ref(8)
const lockInput = ref('')

function rollParentLock() {
  const next = rollLock()
  lockA.value = next.a
  lockB.value = next.b
  lockInput.value = ''
}

watch(
  () => props.resetConfirming,
  (confirming) => {
    if (confirming) rollParentLock()
    else lockInput.value = ''
  },
)

const lockUnlocked = computed(() =>
  parentLockPassed({ a: lockA.value, b: lockB.value }, lockInput.value),
)

function onConfirmReset() {
  if (!lockUnlocked.value) return
  emit('resetConfirm')
}
</script>

<template>
  <section class="settings">
    <header class="head">
      <p class="head-note">声音、护眼、学习报告与本机数据</p>
      <button type="button" class="back" @click="emit('close')">返回</button>
    </header>

    <div class="body">
      <p class="label">音效</p>
      <div class="sound-modes" role="radiogroup" aria-label="音效开关" data-sound-toggle>
        <button
          type="button"
          class="chip"
          :class="{ on: soundEnabled !== false }"
          :aria-pressed="soundEnabled !== false"
          @click="emit('sound', true)"
        >
          开启音效
        </button>
        <button
          type="button"
          class="chip"
          :class="{ on: soundEnabled === false }"
          :aria-pressed="soundEnabled === false"
          @click="emit('sound', false)"
        >
          静音
        </button>
      </div>

      <p class="label">动画</p>
      <div class="sound-modes" role="radiogroup" aria-label="动画强度" data-motion-toggle>
        <button
          type="button"
          class="chip"
          :class="{ on: calmMotion !== true }"
          :aria-pressed="calmMotion !== true"
          @click="emit('motion', false)"
        >
          标准动画
        </button>
        <button
          type="button"
          class="chip"
          :class="{ on: calmMotion === true }"
          :aria-pressed="calmMotion === true"
          data-motion-calm
          @click="emit('motion', true)"
        >
          柔和（少动效）
        </button>
      </div>

      <p class="label">自适应难度</p>
      <div class="sound-modes" role="radiogroup" aria-label="自适应难度" data-adaptive-toggle>
        <button
          type="button"
          class="chip"
          :class="{ on: adaptiveEnabled !== false }"
          :aria-pressed="adaptiveEnabled !== false"
          data-adaptive-on
          @click="emit('adaptive', true)"
        >
          自动升降
        </button>
        <button
          type="button"
          class="chip"
          :class="{ on: adaptiveEnabled === false }"
          :aria-pressed="adaptiveEnabled === false"
          data-adaptive-off
          @click="emit('adaptive', false)"
        >
          固定标准
        </button>
      </div>
      <p class="hint">
        连续答对自动加难，连续出错自动退回一档；全部 12 种玩法均已开启错题重出。
      </p>

      <p class="label">护眼提醒</p>
      <div class="limit-modes" role="radiogroup" aria-label="每日轮数提醒" data-daily-limit>
        <button
          type="button"
          class="chip"
          :class="{ on: dailyLimit == null }"
          :aria-pressed="dailyLimit == null"
          data-daily-limit-option="0"
          @click="emit('dailyLimit', null)"
        >
          不限
        </button>
        <button
          v-for="choice in DAILY_LIMIT_CHOICES"
          :key="choice"
          type="button"
          class="chip"
          :class="{ on: dailyLimit === choice }"
          :aria-pressed="dailyLimit === choice"
          :data-daily-limit-option="choice"
          @click="emit('dailyLimit', choice)"
        >
          {{ choice }} 轮
        </button>
      </div>
      <p class="hint" data-today-rounds>
        今天已完成 {{ todayRounds ?? 0 }} 轮。<template v-if="dailyLimit">到 {{ dailyLimit }} 轮时温和提醒孩子休息（家长可解锁当天继续）。</template><template v-else>设定后，到轮数会温和提醒孩子休息。</template>
      </p>

      <template v-if="props.learningReport">
        <p class="label">近 {{ props.learningReport.windowDays }} 天学习报告</p>
        <learning-report
          :report="props.learningReport"
          :adaptive-enabled="adaptiveEnabled !== false"
        />
      </template>

      <p class="label">当前版本 {{ buildVersion }}</p>
      <p v-if="pending.length === 0" class="locked">已是最新</p>
      <div v-else class="update-box">
        <button type="button" class="install" :disabled="updating" @click="emit('update')">更新</button>
        <version-row
          v-for="group in pending"
          :key="`pending-${group.version}`"
          :version="group.version"
          :date="group.date"
          :summaries="group.summaries"
        />
      </div>

      <template v-if="showInstall">
        <p class="label">安装到桌面</p>
        <button
          type="button"
          class="install"
          :disabled="installBusy"
          @click="emit('install')"
        >
          安装到桌面
        </button>
        <p class="hint" :data-install-kind="installKind">{{ installGuide }}</p>
      </template>

      <p class="label">更新说明</p>
      <div class="history-list">
        <version-row
          v-for="group in history"
          :key="group.version"
          :version="group.version"
          :date="group.date"
          :summaries="group.version === buildVersion ? ['当前版本', ...group.summaries] : group.summaries"
        />
        <p v-if="history.length === 0" class="locked">暂时还没有更新说明。</p>
      </div>

      <p v-if="storageMessage" class="warn">{{ storageMessage }}</p>

      <template v-if="!resetConfirming">
        <button type="button" class="danger" @click="emit('resetAsk')">重置本应用数据</button>
      </template>
      <div v-else class="confirm" data-reset-confirm>
        <p>只清除本应用在这台设备上的未完成进度、贴纸与设置，不能恢复。</p>
        <label class="parent-lock" :data-reset-lock-a="lockA" :data-reset-lock-b="lockB">
          <span>家长确认：{{ lockA }} × {{ lockB }} =</span>
          <input
            v-model="lockInput"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            class="lock-input"
            data-reset-lock-input
            aria-label="家长确认乘法答案"
            placeholder="?"
          />
        </label>
        <div class="row">
          <button type="button" class="ghost" @click="emit('resetCancel')">取消</button>
          <button
            type="button"
            class="danger"
            data-reset-submit
            :disabled="!lockUnlocked"
            @click="onConfirmReset"
          >
            确认重置
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.settings {
  display: grid;
  gap: 10px;
  padding-bottom: 12px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 8px;
  border-bottom: 1.5px dashed rgba(59, 42, 26, 0.16);
}

.head-note {
  margin: 0;
  font-size: 0.94rem;
  font-weight: 750;
  color: var(--muted);
}

.body,
.history-list,
.update-box {
  display: grid;
  gap: 10px;
}

.label,
.locked,
.warn,
.confirm p,
.hint {
  margin: 0;
}

.label {
  margin-top: 6px;
  font-size: 0.98rem;
  font-weight: 800;
  color: #5b3f26;
}

.back,
.chip,
.danger,
.ghost,
.install {
  min-height: 48px;
  padding: 8px 16px 10px;
  border: 2.5px solid var(--line);
  border-radius: 16px;
  background: linear-gradient(180deg, #fffdf9 0%, #f6e4c8 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #9f7952;
  font-weight: 800;
}

.back:active,
.chip:active,
.danger:active,
.ghost:active,
.install:active:not(:disabled) {
  transform: translateY(2px);
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.5),
    0 1px 0 #9f7952;
}

.chip.on {
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: var(--bevel-teal);
}

.sound-modes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.limit-modes {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.limit-modes .chip {
  padding-left: 4px;
  padding-right: 4px;
}

.locked {
  padding: 12px 14px;
  border: 2.5px solid var(--line);
  border-radius: 18px;
  background: linear-gradient(180deg, #fffdf9 0%, #f8ebd5 100%);
  box-shadow:
    inset 0 2px 0 #ffffff,
    0 3px 0 #b18b62;
  font-weight: 700;
}

.warn,
.confirm p {
  color: var(--coral-dark);
  font-weight: 700;
}

.confirm {
  margin-top: 4px;
  padding: 12px 14px;
  border: 2.5px solid var(--line);
  border-radius: 18px;
  background: #fff3eb;
  box-shadow: 0 3px 0 #b87e65;
}

.parent-lock {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 10px;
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

.hint {
  color: var(--muted);
  font-size: 0.92rem;
  font-weight: 650;
  line-height: 1.4;
}

.danger {
  margin-top: 6px;
  width: 100%;
  background: linear-gradient(180deg, #f07e62 0%, #d95a3c 100%);
  color: #fffdf8;
  box-shadow:
    inset 0 2px 0 rgba(255, 255, 255, 0.35),
    0 4px 0 #963922;
}

.danger:disabled {
  background: linear-gradient(180deg, #e7c2b6 0%, #d6afa3 100%);
  color: rgba(255, 253, 248, 0.85);
  border-color: rgba(59, 42, 26, 0.4);
  box-shadow: none;
  transform: none;
}

.confirm .danger {
  margin-top: 0;
}

.install {
  width: 100%;
  background: linear-gradient(180deg, #3bb8a8 0%, #269284 100%);
  color: #fffdf8;
  box-shadow: var(--bevel-teal);
}

.row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 10px;
}

.update-box {
  padding: 10px;
  border: 2.5px solid var(--line);
  border-radius: 20px;
  background: rgba(255, 253, 248, 0.65);
}
</style>
