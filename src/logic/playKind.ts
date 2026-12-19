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

export const PLAY_OPTIONS: { id: PlayKind; label: string }[] = [
  { id: 'practice', label: '➕ 算式' },
  { id: 'seesaw', label: '⚖️ 跷跷板' },
  { id: 'bowl', label: '🐭 小老鼠' },
  { id: 'frog', label: '🐸 青蛙' },
  { id: 'train', label: '🚂 小火车' },
  { id: 'croc', label: '🐊 小鳄鱼' },
  { id: 'squirrel', label: '🐿️ 小松鼠' },
  { id: 'tenbox', label: '📦 凑十箱' },
  { id: 'clock', label: '🕰️ 小闹钟' },
  { id: 'digital', label: '⏱️ 电子表' },
  { id: 'shop', label: '🛒 小卖部' },
  { id: 'grid', label: '🧩 百数表' },
]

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
