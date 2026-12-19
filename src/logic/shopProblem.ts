import { ROUND_SIZE, shuffle } from './makeProblem'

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

export type ShopFilter = 'mix' | 'pay' | 'change'

/**
 * 生成一局 10 题「🛒 小卖部」：
 * - mix: 5 道硬币凑钱付账 + 5 道收钱找零（默认）
 * - pay: 全部付钱凑硬币
 * - change: 全部收钱找零
 */
export function makeShopRound(
  rng: () => number = Math.random,
  count = ROUND_SIZE,
  filter: ShopFilter = 'mix',
): ShopProblem[] {
  const items = shuffle([...SHOP_ITEMS], rng)
  const payCount = filter === 'pay' ? count : filter === 'change' ? 0 : Math.ceil(count / 2)
  const changeCount = count - payCount

  // 付钱：既有 10 以内（如 6/7/8/9）也有十几元（如 11/12/13/15/16/17）锻炼 10+5+1 组合
  const payPrices = shuffle([4, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18], rng).slice(0, payCount)

  // 找零：10 元买 1..8 元 或 20 元买 11..18 元（找零额 2..9 元为主，另含少量 11..14 元）
  const changeCandidates: Array<{ paid: number; price: number }> = [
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
  const changePicked = shuffle(changeCandidates, rng).slice(0, changeCount)

  const problems: ShopProblem[] = []
  let idx = 0
  for (const price of payPrices) {
    problems.push({
      kind: 'pay',
      item: items[idx % items.length]!.id,
      price,
      paid: 0,
      target: price,
    })
    idx += 1
  }
  for (const c of changePicked) {
    problems.push({
      kind: 'change',
      item: items[idx % items.length]!.id,
      price: c.price,
      paid: c.paid,
      target: c.paid - c.price,
    })
    idx += 1
  }
  return shuffle(problems, rng)
}
