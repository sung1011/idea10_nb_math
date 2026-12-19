export type PlayKind =
  | 'practice'
  | 'seesaw'
  | 'bowl'
  | 'frog'
  | 'train'
  | 'croc'
  | 'squirrel'
  | 'tenbox'
  | 'clock'
  | 'digital'
  | 'shop'
  | 'grid'

export type PlayOption = {
  id: PlayKind
  label: string
  emoji: string
  title: string
  desc: string
  group: 'foundation' | 'advanced' | 'life'
}

export type PlayGroup = {
  id: 'foundation' | 'advanced' | 'life'
  title: string
  subtitle: string
  items: PlayOption[]
}

export const PLAY_OPTIONS: PlayOption[] = [
  { id: 'practice', label: '➕ 算式', emoji: '➕', title: '算式', desc: '加减口算', group: 'foundation' },
  { id: 'seesaw', label: '⚖️ 跷跷板', emoji: '⚖️', title: '跷跷板', desc: '填数平衡', group: 'foundation' },
  { id: 'bowl', label: '🐭 小老鼠', emoji: '🐭', title: '小老鼠', desc: '猜袋里数', group: 'foundation' },
  { id: 'frog', label: '🐸 青蛙', emoji: '🐸', title: '青蛙', desc: '荷叶跳数', group: 'foundation' },
  { id: 'train', label: '🚂 小火车', emoji: '🚂', title: '小火车', desc: '车厢凑十', group: 'foundation' },
  { id: 'croc', label: '🐊 小鳄鱼', emoji: '🐊', title: '小鳄鱼', desc: '比比大小', group: 'foundation' },
  { id: 'squirrel', label: '🐿️ 小松鼠', emoji: '🐿️', title: '小松鼠', desc: '两步连算', group: 'advanced' },
  { id: 'tenbox', label: '📦 凑十箱', emoji: '📦', title: '凑十箱', desc: '20内进退位', group: 'advanced' },
  { id: 'clock', label: '🕰️ 小闹钟', emoji: '🕰️', title: '小闹钟', desc: '整点半点', group: 'life' },
  { id: 'digital', label: '⏱️ 电子表', emoji: '⏱️', title: '电子表', desc: '液晶认时间', group: 'life' },
  { id: 'shop', label: '🛒 小卖部', emoji: '🛒', title: '小卖部', desc: '付钱找零', group: 'life' },
  { id: 'grid', label: '🧩 百数表', emoji: '🧩', title: '百数表', desc: '十字规律', group: 'life' },
]

export const PLAY_GROUPS: PlayGroup[] = [
  {
    id: 'foundation',
    title: '10 以内数感',
    subtitle: '启蒙打底',
    items: PLAY_OPTIONS.filter((item) => item.group === 'foundation'),
  },
  {
    id: 'advanced',
    title: '20 以内进阶',
    subtitle: '连算与凑十',
    items: PLAY_OPTIONS.filter((item) => item.group === 'advanced'),
  },
  {
    id: 'life',
    title: '生活与规律',
    subtitle: '时钟·钱币·百数',
    items: PLAY_OPTIONS.filter((item) => item.group === 'life'),
  },
]

export function playOptionOf(kind: PlayKind): PlayOption {
  return PLAY_OPTIONS.find((item) => item.id === kind) ?? PLAY_OPTIONS[0]!
}

export function playKindOf(view: string): PlayKind | null {
  if (view === 'practice' || view === 'complete') return 'practice'
  if (view === 'seesaw' || view === 'seesawComplete') return 'seesaw'
  if (view === 'bowl' || view === 'bowlComplete') return 'bowl'
  if (view === 'frog' || view === 'frogComplete') return 'frog'
  if (view === 'train' || view === 'trainComplete') return 'train'
  if (view === 'croc' || view === 'crocComplete') return 'croc'
  if (view === 'squirrel' || view === 'squirrelComplete') return 'squirrel'
  if (view === 'tenbox' || view === 'tenboxComplete') return 'tenbox'
  if (view === 'clock' || view === 'clockComplete') return 'clock'
  if (view === 'digital' || view === 'digitalComplete') return 'digital'
  if (view === 'shop' || view === 'shopComplete') return 'shop'
  if (view === 'grid' || view === 'gridComplete') return 'grid'
  return null
}

export function isPlayKind(value: string): value is PlayKind {
  return (
    value === 'practice' ||
    value === 'seesaw' ||
    value === 'bowl' ||
    value === 'frog' ||
    value === 'train' ||
    value === 'croc' ||
    value === 'squirrel' ||
    value === 'tenbox' ||
    value === 'clock' ||
    value === 'digital' ||
    value === 'shop' ||
    value === 'grid'
  )
}
