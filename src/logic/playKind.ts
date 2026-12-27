import {
  isPlayKind,
  MODE_BY_KIND,
  MODE_REGISTRY,
  playKindOf,
  type PlayGroupId,
  type PlayKind,
} from './modeRegistry'

export { isPlayKind, playKindOf, type PlayKind }

export type PlayOption = {
  id: PlayKind
  label: string
  emoji: string
  title: string
  desc: string
  group: PlayGroupId
}

export type PlayGroup = {
  id: PlayGroupId
  title: string
  subtitle: string
  items: PlayOption[]
}

export const PLAY_OPTIONS: PlayOption[] = MODE_REGISTRY.map((mode) => ({
  id: mode.id,
  label: mode.label,
  emoji: mode.emoji,
  title: mode.title,
  desc: mode.desc,
  group: mode.group,
}))

const GROUP_SPECS: readonly { id: PlayGroupId; title: string; subtitle: string }[] = [
  { id: 'foundation', title: '10 以内数感', subtitle: '启蒙打底' },
  { id: 'advanced', title: '20 以内进阶', subtitle: '连算与凑十' },
  { id: 'life', title: '生活与规律', subtitle: '时钟·钱币·百数' },
]

export const PLAY_GROUPS: PlayGroup[] = GROUP_SPECS.map((spec) => ({
  ...spec,
  items: PLAY_OPTIONS.filter((item) => item.group === spec.id),
}))

export function playOptionOf(kind: PlayKind): PlayOption {
  const mode = MODE_BY_KIND[kind]
  return {
    id: mode.id,
    label: mode.label,
    emoji: mode.emoji,
    title: mode.title,
    desc: mode.desc,
    group: mode.group,
  }
}
