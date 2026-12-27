// 统一玩法注册表（单一事实源）：
// 集中声明全部 12 种玩法的元数据、视图名自动推导、贴纸键映射与模式联动标记。
// 新增玩法时只需在此处调用 defineMode 注册，视图类型、贴纸映射、完成页路由与分组自动生效。

import type { StickerId } from './stickerPool'

export const EXTRA_PLAY_KINDS = [
  'seesaw',
  'bowl',
  'frog',
  'train',
  'croc',
  'squirrel',
  'tenbox',
  'clock',
  'digital',
  'shop',
  'grid',
] as const

export type ExtraPlayKind = (typeof EXTRA_PLAY_KINDS)[number]
export type PlayKind = 'practice' | ExtraPlayKind
export const PLAY_KINDS: readonly PlayKind[] = ['practice', ...EXTRA_PLAY_KINDS]

/** 由玩法标识自动推导全部游戏视图名，不再手写 24 个视图联合类型 */
export type CompleteViewOf<K extends ExtraPlayKind> = `${K}Complete`
export type GameView = 'practice' | 'complete' | ExtraPlayKind | CompleteViewOf<ExtraPlayKind>
export type View = GameView | 'settings'

/** 磁盘快照里的贴纸字段（保留 `${kind}Sticker` 键名，完全兼容历史存档） */
export type ModeStickerKey<K extends ExtraPlayKind = ExtraPlayKind> = `${K}Sticker`
export type ModeStickerFields = { [K in ExtraPlayKind as ModeStickerKey<K>]?: StickerId }
export type StickerMap = Record<PlayKind, StickerId | ''>

export type PlayGroupId = 'foundation' | 'advanced' | 'life'

export type ModeDefinition<K extends PlayKind = PlayKind> = {
  readonly id: K
  readonly label: string
  readonly emoji: string
  readonly title: string
  readonly desc: string
  readonly group: PlayGroupId
  /** 完成页视图名（practice -> complete，其余 -> `${id}Complete`） */
  readonly completeView: GameView
  /** 是否随设置页加减模式（add/sub/mix）重置当前未完成进度 */
  readonly resetOnModeChange: boolean
  /** SaveData 里的完成轮数字段名（用于统一汇总总完成轮数） */
  readonly roundsStatKey: string
}

export function defineMode<K extends PlayKind>(spec: {
  id: K
  emoji: string
  title: string
  desc: string
  group: PlayGroupId
  resetOnModeChange?: boolean
  roundsStatKey?: string
}): ModeDefinition<K> {
  return {
    id: spec.id,
    label: `${spec.emoji} ${spec.title}`,
    emoji: spec.emoji,
    title: spec.title,
    desc: spec.desc,
    group: spec.group,
    completeView: (spec.id === 'practice' ? 'complete' : `${spec.id}Complete`) as GameView,
    resetOnModeChange: spec.resetOnModeChange ?? false,
    roundsStatKey:
      spec.roundsStatKey ?? (spec.id === 'practice' ? 'roundsCompleted' : `${spec.id}RoundsCompleted`),
  }
}

export const MODE_REGISTRY: readonly ModeDefinition[] = [
  defineMode({
    id: 'practice',
    emoji: '➕',
    title: '算式',
    desc: '加减口算',
    group: 'foundation',
    resetOnModeChange: true,
  }),
  defineMode({ id: 'seesaw', emoji: '⚖️', title: '跷跷板', desc: '填数平衡', group: 'foundation' }),
  defineMode({
    id: 'bowl',
    emoji: '🐭',
    title: '小老鼠',
    desc: '猜袋里数',
    group: 'foundation',
    resetOnModeChange: true,
  }),
  defineMode({ id: 'frog', emoji: '🐸', title: '青蛙', desc: '荷叶跳数', group: 'foundation' }),
  defineMode({ id: 'train', emoji: '🚂', title: '小火车', desc: '车厢凑十', group: 'foundation' }),
  defineMode({
    id: 'croc',
    emoji: '🐊',
    title: '小鳄鱼',
    desc: '比比大小',
    group: 'foundation',
    resetOnModeChange: true,
  }),
  defineMode({
    id: 'squirrel',
    emoji: '🐿️',
    title: '小松鼠',
    desc: '两步连算',
    group: 'advanced',
    resetOnModeChange: true,
  }),
  defineMode({
    id: 'tenbox',
    emoji: '📦',
    title: '凑十箱',
    desc: '20内进退位',
    group: 'advanced',
    resetOnModeChange: true,
  }),
  defineMode({ id: 'clock', emoji: '🕰️', title: '小闹钟', desc: '整点半点', group: 'life' }),
  defineMode({ id: 'digital', emoji: '⏱️', title: '电子表', desc: '液晶认时间', group: 'life' }),
  defineMode({ id: 'shop', emoji: '🛒', title: '小卖部', desc: '付钱找零', group: 'life' }),
  defineMode({ id: 'grid', emoji: '🧩', title: '百数表', desc: '十字规律', group: 'life' }),
]

export const MODE_BY_KIND: Record<PlayKind, ModeDefinition> = Object.fromEntries(
  MODE_REGISTRY.map((mode) => [mode.id, mode]),
) as Record<PlayKind, ModeDefinition>

const PLAY_KIND_SET = new Set<string>(PLAY_KINDS)
const EXTRA_KIND_SET = new Set<string>(EXTRA_PLAY_KINDS)
const GAME_VIEW_SET = new Set<string>([
  'practice',
  'complete',
  ...EXTRA_PLAY_KINDS,
  ...EXTRA_PLAY_KINDS.map((k) => `${k}Complete`),
])

export function isPlayKind(value: string): value is PlayKind {
  return PLAY_KIND_SET.has(value)
}

export function isExtraPlayKind(value: string): value is ExtraPlayKind {
  return EXTRA_KIND_SET.has(value)
}

export function isGameView(value: unknown): value is GameView {
  return typeof value === 'string' && GAME_VIEW_SET.has(value)
}

export function completeViewOf(kind: PlayKind): GameView {
  return MODE_BY_KIND[kind].completeView
}

export function stickerKeyOf<K extends ExtraPlayKind>(kind: K): ModeStickerKey<K> {
  return `${kind}Sticker`
}

export function playKindOf(view: string): PlayKind | null {
  if (view === 'practice' || view === 'complete') return 'practice'
  if (isExtraPlayKind(view)) return view
  if (view.endsWith('Complete')) {
    const base = view.slice(0, -'Complete'.length)
    if (isExtraPlayKind(base)) return base
  }
  return null
}

/** 若视图是任一非算数玩法的完成页，返回对应 ExtraPlayKind；否则返回 null */
export function extraCompleteKindOf(view: string): ExtraPlayKind | null {
  if (!view.endsWith('Complete')) return null
  const base = view.slice(0, -'Complete'.length)
  return isExtraPlayKind(base) ? base : null
}

export function emptyStickers(): StickerMap {
  return Object.fromEntries(PLAY_KINDS.map((kind) => [kind, ''])) as StickerMap
}

export function activeStickerIds(stickers: StickerMap, extraId?: StickerId): Array<StickerId | undefined> {
  const out: Array<StickerId | undefined> = []
  if (extraId) out.push(extraId)
  for (const kind of PLAY_KINDS) {
    const id = stickers[kind]
    if (id) out.push(id)
  }
  return out
}
