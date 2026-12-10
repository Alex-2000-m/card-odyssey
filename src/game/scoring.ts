import {
  cardPoints,
  HANDS,
  PARTNERS,
  potency,
  rankName,
  suitNames,
  type Card,
  type Hand,
  type Unit,
} from './data'

export function classify(cards: readonly Card[]): {
  type: Hand
  scoring: Card[]
} {
  if (cards.length === 0 || cards.length > 5)
    throw new RangeError('选择一至五张牌')
  const groups = new Map<number, Card[]>()
  for (const card of cards) {
    const group = groups.get(card.rank)
    if (group) group.push(card)
    else groups.set(card.rank, [card])
  }
  const ordered = [...groups.values()].sort(
    (a, b) => b.length - a.length || b[0].rank - a[0].rank,
  )
  const ranks = [...groups.keys()].sort((a, b) => a - b)
  const straight =
    ranks.length === 5 &&
    (ranks[4] - ranks[0] === 4 || ranks.join(',') === '2,3,4,5,14')
  const flush =
    cards.length === 5 && cards.every((c) => c.suit === cards[0].suit)
  const biggest = ordered[0].length
  const outcome = (type: Hand, scoring: readonly Card[] = cards) => ({
    type,
    scoring: cards.filter((c) => scoring.includes(c)),
  })
  if (biggest === 5) return outcome('five')
  if (straight && flush) return outcome('sf')
  if (biggest === 4) return outcome('four', ordered[0])
  if (biggest === 3 && ordered[1]?.length === 2) return outcome('full')
  if (flush) return outcome('flush')
  if (straight) return outcome('straight')
  if (biggest === 3) return outcome('three', ordered[0])
  if (ordered[1]?.length === 2)
    return outcome('two', [...ordered[0], ...ordered[1]])
  if (biggest === 2) return outcome('pair', ordered[0])
  return outcome('high', ordered[0])
}

export interface Conditions {
  seals?: number
  region: number
  boss: boolean
  turn: number
  previous: Hand | null
  coins: number
}
export function score(
  cards: readonly Card[],
  units: readonly Unit[],
  ctx: Conditions,
  trace = true,
) {
  const { type, scoring } = classify(cards)
  const strength = Array<number>(PARTNERS.length).fill(0)
  for (const u of units) strength[u.kind] += potency(u)
  let chips = HANDS[type][1] + (ctx.seals ?? ctx.region) * 8
  let additive = HANDS[type][2] + (ctx.seals ?? ctx.region)
  let factor = 1
  let triggers = 0
  const active = new Set<number>()
  const lines: string[] = trace
    ? [
        HANDS[type][0] +
          '与地区印记 · ' +
          chips +
          ' 筹码 × ' +
          additive +
          ' 倍率',
      ]
    : []
  scoring.forEach((card, i) => {
    const repeatFirst = i === 0 ? strength[8] : 0
    const repeatLast = i === scoring.length - 1 ? 2 * strength[9] : 0
    const hits = 1 + Number(card.effect === 'echo') + repeatFirst + repeatLast
    if (repeatFirst) active.add(8)
    if (repeatLast) active.add(9)
    triggers += hits
    const face =
      ctx.boss && ctx.region === 0 && card.rank < 5 ? 0 : cardPoints(card.rank)
    const smith = card.effect === 'plain' ? 0 : 25 * strength[4]
    const perHit =
      face * (card.effect === 'gold' ? 2 : 1) +
      card.bonus +
      smith +
      (card.effect === 'growth' ? 5 : 0)
    chips += hits * perHit
    if (smith) active.add(4)
    const fire = card.effect === 'fire' ? 3 * hits : 0
    additive += fire
    const witch = card.rank === 7 ? strength[2] : 0
    if (witch) active.add(2)
    const product =
      (card.effect === 'star' ? 1.4 ** hits : 1) * 1.5 ** (witch * hits)
    factor *= product
    if (trace)
      lines.push(
        suitNames[card.suit] +
          rankName(card.rank) +
          ' ×' +
          hits +
          ' 次 · +' +
          hits * perHit +
          ' 筹码' +
          (smith ? '（含铁匠）' : '') +
          (fire ? ' · +' + fire + ' 倍率' : '') +
          (product !== 1 ? ' · ×' + Number(product.toFixed(3)) : ''),
      )
  })
  function add(kind: number, amount: number) {
    if (!amount) return
    additive += amount
    active.add(kind)
    if (trace) lines.push(PARTNERS[kind].name + ' · +' + amount + ' 倍率')
  }
  function multiply(kind: number, scale: number) {
    if (scale === 1) return
    factor *= scale
    active.add(kind)
    if (trace)
      lines.push(PARTNERS[kind].name + ' · ×' + Number(scale.toFixed(3)))
  }
  if (type === 'straight' || type === 'sf') add(1, 6 * strength[1])
  if (type === 'pair' || type === 'two') add(6, 4 * strength[6])
  add(3, 3 * strength[3])
  add(5, Math.floor(ctx.coins / 5) * strength[5])
  multiply(10, 1.2 ** (Math.min(5, Math.floor(ctx.coins / 10)) * strength[10]))
  multiply(11, 2 ** strength[11])
  if (ctx.boss && ctx.region === 1 && ctx.previous === type) {
    factor *= 0.5
    if (trace) lines.push('轮生荆棘 · ×0.5')
  }
  const mult = Math.min(9999, additive * factor)
  if (trace && mult === 9999) lines.push('达到单手倍率上限 9999')
  return {
    type,
    chips,
    mult,
    total: Math.floor(chips * mult),
    triggers,
    lines,
    scoring: scoring.map((c) => c.id),
    allies: [...active].map((k) => PARTNERS[k].name),
  }
}
