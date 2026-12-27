import {
  DEFAULT_DIFFICULTY,
  ROUND_SIZE,
  shuffle,
  type DifficultyLevel,
} from './makeProblem'

export type ShopKind = 'pay' | 'change'
export type ShopCoin = 1 | 5 | 10

export const SHOP_COINS: readonly ShopCoin[] = [1, 5, 10]
export const SHOP_MAX_TRAY = 12

export type ShopItemId =
  | 'apple'
  | 'cupcake'
  | 'icecream'
  | 'cookie'
  | 'balloon'
  | 'car'
  | 'bear'
  | 'juice'
  | 'strawberry'
  | 'pencil'

export type ShopItemSpec = {
  id: ShopItemId
  name: string
  emoji: string
}

export const SHOP_ITEMS: readonly ShopItemSpec[] = [
  { id: 'apple', name: '苹果', emoji: '🍎' },
  { id: 'cupcake', name: '小蛋糕', emoji: '🧁' },
  { id: 'icecream', name: '甜筒', emoji: '🍦' },
  { id: 'cookie', name: '饼干', emoji: '🍪' },
  { id: 'balloon', name: '气球', emoji: '🎈' },
  { id: 'car', name: '小汽车', emoji: '🚗' },
  { id: 'bear', name: '小熊', emoji: '🧸' },
  { id: 'juice', name: '果汁', emoji: '🧃' },
  { id: 'strawberry', name: '草莓', emoji: '🍓' },
  { id: 'pencil', name: '彩笔', emoji: '🖍️' },
]

export type ShopProblem = {
  kind: ShopKind
  item: ShopItemId
  price: number
  /** 仅 change（找零）时有效，表示客人递出的纸币面额（10 或 20） */
  paid: number
  /** 托盘应放硬币总额：pay 时等于 price，change 时等于 paid - price */
  target: number
}

const VALID_ITEMS = new Set<string>(SHOP_ITEMS.map((i) => i.id))

export function isShopItemId(raw: unknown): raw is ShopItemId {
  return typeof raw === 'string' && VALID_ITEMS.has(raw)
}

export function isShopCoin(raw: unknown): raw is ShopCoin {
  return raw === 1 || raw === 5 || raw === 10
}

export function shopItemOf(id: ShopItemId): ShopItemSpec {
  return SHOP_ITEMS.find((item) => item.id === id) ?? SHOP_ITEMS[0]!
}

export function isShopProblem(raw: unknown): raw is ShopProblem {
  if (!raw || typeof raw !== 'object') return false
  const rec = raw as Record<string, unknown>
  if (rec.kind !== 'pay' && rec.kind !== 'change') return false
  if (!isShopItemId(rec.item)) return false
  const { price, paid, target } = rec
  if (typeof price !== 'number' || !Number.isInteger(price)) return false
  if (typeof paid !== 'number' || !Number.isInteger(paid)) return false
  if (typeof target !== 'number' || !Number.isInteger(target)) return false
  if (rec.kind === 'pay') {
    return price >= 2 && price <= 19 && paid === 0 && target === price
  }
  return (
    (paid === 10 || paid === 20) &&
    price >= 1 &&
    price < paid &&
    target === paid - price &&
    target >= 1 &&
    target <= 15
  )
}

export function shopKey(p: ShopProblem): string {
  return p.kind === 'pay' ? `pay:${p.price}` : `change:${p.paid}:${p.price}`
}

export function parseShopKey(
  key: string,
): { kind: 'pay'; price: number } | { kind: 'change'; paid: 10 | 20; price: number } | null {
  const payMatch = /^pay:(\d{1,2})$/.exec(key)
  if (payMatch) {
    const price = Number(payMatch[1])
    return price >= 2 && price <= 19 ? { kind: 'pay', price } : null
  }
  const changeMatch = /^change:(10|20):(\d{1,2})$/.exec(key)
  if (changeMatch) {
    const paid = Number(changeMatch[1]) as 10 | 20
    const price = Number(changeMatch[2])
    const target = paid - price
    return price >= 1 && price < paid && target >= 1 && target <= 15
      ? { kind: 'change', paid, price }
      : null
  }
  return null
}

export type ShopFilter = 'mix' | 'pay' | 'change'

/**
 * 生成一局 10 题「🛒 小卖部」：
 * - mix: 默认 5 道付钱 + 5 道找零（基础偏小额付钱/10元找零，进阶偏大额付钱/20元找零）
 * - pay: 全部付钱凑硬币
 * - change: 全部收钱找零
 */
export function makeShopRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  filter: ShopFilter = 'mix',
  missedKeys: readonly string[] = [],
  difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): ShopProblem[] {
  const items = shuffle([...SHOP_ITEMS], rng)
  const problems: ShopProblem[] = []
  const seen = new Set<string>()
  let idx = 0
  const seedCap = Math.min(3, Math.max(1, count - 2))

  for (const raw of missedKeys) {
    if (problems.length >= seedCap) break
    const parsed = parseShopKey(raw)
    if (!parsed) continue
    if (filter === 'pay' && parsed.kind !== 'pay') continue
    if (filter === 'change' && parsed.kind !== 'change') continue
    const item = items[idx % items.length]!.id
    const built: ShopProblem =
      parsed.kind === 'pay'
        ? { kind: 'pay', item, price: parsed.price, paid: 0, target: parsed.price }
        : { kind: 'change', item, price: parsed.price, paid: parsed.paid, target: parsed.paid - parsed.price }
    const k = shopKey(built)
    if (seen.has(k) || !isShopProblem(built)) continue
    seen.add(k)
    problems.push(built)
    idx += 1
  }

  const targetPayCount =
    filter === 'pay'
      ? count
      : filter === 'change'
        ? 0
        : difficulty === 1
          ? Math.min(count, Math.ceil(count * 0.7))
          : difficulty === 3
            ? Math.max(2, Math.floor(count * 0.3))
            : Math.ceil(count / 2)

  const payCount = Math.max(0, targetPayCount - problems.filter((p) => p.kind === 'pay').length)
  const changeCount = Math.max(0, count - problems.length - payCount)

  const payPool =
    difficulty === 1
      ? [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
      : difficulty === 3
        ? [12, 13, 14, 15, 16, 17, 18, 19, 9, 11]
        : [4, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18]

  const easyChange: Array<{ paid: number; price: number }> = [
    { paid: 10, price: 2 },
    { paid: 10, price: 3 },
    { paid: 10, price: 4 },
    { paid: 10, price: 5 },
    { paid: 10, price: 6 },
    { paid: 10, price: 7 },
    { paid: 10, price: 8 },
    { paid: 10, price: 9 },
    { paid: 20, price: 15 },
    { paid: 20, price: 16 },
  ]
  const hardChange: Array<{ paid: number; price: number }> = [
    { paid: 20, price: 8 },
    { paid: 20, price: 9 },
    { paid: 20, price: 11 },
    { paid: 20, price: 12 },
    { paid: 20, price: 13 },
    { paid: 20, price: 14 },
    { paid: 20, price: 16 },
    { paid: 20, price: 17 },
    { paid: 20, price: 7 },
    { paid: 10, price: 3 },
  ]
  const stdChange: Array<{ paid: number; price: number }> = [
    { paid: 10, price: 2 },
    { paid: 10, price: 3 },
    { paid: 10, price: 4 },
    { paid: 10, price: 6 },
    { paid: 10, price: 7 },
    { paid: 10, price: 8 },
    { paid: 20, price: 12 },
    { paid: 20, price: 13 },
    { paid: 20, price: 14 },
    { paid: 20, price: 15 },
    { paid: 20, price: 16 },
    { paid: 20, price: 18 },
    { paid: 20, price: 8 },
    { paid: 20, price: 9 },
  ]
  const changeCandidates =
    difficulty === 1 ? easyChange : difficulty === 3 ? hardChange : stdChange

  let addedPay = 0
  for (const price of shuffle([...payPool, 4, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18], rng)) {
    if (addedPay >= payCount || problems.length >= count) break
    const k = `pay:${price}`
    if (seen.has(k)) continue
    seen.add(k)
    problems.push({
      kind: 'pay',
      item: items[idx % items.length]!.id,
      price,
      paid: 0,
      target: price,
    })
    idx += 1
    addedPay += 1
  }

  let addedChange = 0
  for (const c of shuffle([...changeCandidates, ...stdChange], rng)) {
    if (addedChange >= changeCount || problems.length >= count) break
    const k = `change:${c.paid}:${c.price}`
    if (seen.has(k)) continue
    seen.add(k)
    problems.push({
      kind: 'change',
      item: items[idx % items.length]!.id,
      price: c.price,
      paid: c.paid,
      target: c.paid - c.price,
    })
    idx += 1
    addedChange += 1
  }

  return shuffle(problems.slice(0, count), rng)
}
