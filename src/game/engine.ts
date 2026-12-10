import {
  ECONOMY as E,
  NODES,
  ODDS,
  PARTNERS,
  PRICES,
  REGION_EFFECTS,
  potency,
  REGIONS,
  REWARDS,
  STARTING_CARDS,
  SUITS,
  type Card,
  type Hand,
  type Unit,
} from './data'
import { roll, seedHash, shuffle } from './random'
import { classify, score } from './scoring'

export type Phase =
  | 'map'
  | 'battle'
  | 'spoils'
  | 'packs'
  | 'tavern'
  | 'camp'
  | 'lost'
  | 'won'
export interface Battle {
  hand: number[]
  pile: number[]
  discard: number[]
  plays: number
  swaps: number
  goal: number
  sum: number
  previous: Hand | null
  frozen: number | null
  maxSwaps: number
  mulligan: boolean
}
export interface Slot {
  kind: number | null
  locked: boolean
}
export interface Pack {
  theme: 'pair' | 'run' | 'realm'
  cards: Card[]
}
export interface Receipt {
  title: string
  chips: number
  mult: number
  points: number
  triggers: number
  allies: string[]
  lines: string[]
}
export interface Game {
  version: 3
  seed: string
  rng: number
  phase: Phase
  region: number
  path: number[]
  position: number
  frontier: number
  otherPaths: number[][]
  coins: number
  deck: Card[]
  nextId: number
  units: Unit[]
  shop: Slot[]
  packs: Pack[]
  battle: Battle | null
  last: Receipt | null
  reward: number
  interest: number
  campUsed: boolean
  victories: number
  peak: number
  message: string
  packRolls: number
}
export type Action =
  | { type: 'enter' | 'return'; node: number }
  | { type: 'region'; region: number }
  | { type: 'play' | 'swap'; ids: number[] }
  | { type: 'buy' | 'sell' | 'lock' | 'pack'; index: number }
  | { type: 'upgrade' | 'remove'; id: number }
  | { type: 'refresh' | 'leave' | 'claim' | 'rerollPacks' | 'mulligan' }
export function newGame(seed: string): Game {
  const deck = STARTING_CARDS.map(([rank, suit], i) => ({
    id: i + 1,
    rank,
    suit,
    effect: 'plain' as const,
    bonus: 0,
  }))
  return {
    version: 3,
    seed,
    rng: seedHash(seed),
    phase: 'map',
    region: 0,
    path: [],
    position: -1,
    frontier: 0,
    otherPaths: REGIONS.map(() => []),
    coins: E.start,
    nextId: 13,
    deck,
    units: [],
    shop: [],
    packs: [],
    battle: null,
    last: null,
    reward: 0,
    interest: 0,
    campUsed: false,
    victories: 0,
    peak: 0,
    message: '',
    packRolls: 0,
  }
}
// The gate links both roads. Visited roads permit free transit in either direction.
export function reachableSites(path: readonly number[]) {
  const visited = new Set(path)
  return NODES.flatMap((n, i) => {
    if (visited.has(i)) return []
    const linked =
      i === 0 ||
      i === 1 ||
      path.some((j) => NODES[j].to.includes(i) || n.to.includes(j))
    return linked ? [i] : []
  })
}
export function choices(g: Game) {
  return reachableSites(g.path)
}
function moveRegion(g: Game, region: number) {
  g.otherPaths[g.region] = g.path
  g.region = region
  g.path = g.otherPaths[region]
  g.otherPaths[region] = []
  g.position = g.path.at(-1) ?? -1
  g.last = null
}
export function currentNode(g: Game) {
  return g.path.at(-1) ?? 0
}
export function target(g: Game) {
  const kind = NODES[currentNode(g)].type
  return (
    g.battle?.goal ??
    REGIONS[g.region].targets[kind === 'boss' ? 2 : kind === 'elite' ? 1 : 0]
  )
}
export function context(g: Game) {
  return {
    region: g.region,
    seals: g.frontier,
    boss: NODES[currentNode(g)].type === 'boss',
    turn: 4 - (g.battle?.plays ?? 4),
    previous: g.battle?.previous ?? null,
    coins: g.coins,
  }
}
export function allowedPlay(g: Game, cards: Card[]) {
  const b = g.battle
  if (!b || !cards.length || cards.some((c) => c.id === b.frozen)) return false
  return !(
    context(g).boss &&
    g.region === 4 &&
    b.previous === classify(cards).type
  )
}
function applyHandRule(g: Game, b: Battle) {
  if (!context(g).boss) return
  if (g.region === 2) b.frozen = b.hand[roll(g, b.hand.length)]
  if (g.region !== 4 || b.previous !== 'high') return
  // With six different ranks, a pair is impossible. Check all six five-card subsets for a flush/straight.
  const cards = b.hand.map((id) => g.deck.find((c) => c.id === id)!)
  if (new Set(cards.map((c) => c.rank)).size !== cards.length) return
  if (
    !cards.some(
      (_, i) => classify(cards.filter((__, j) => j !== i)).type !== 'high',
    )
  ) {
    b.previous = null
    g.message = '整手无法组成其他牌型，本次封禁已解除'
  }
}
function refill(g: Game, b: Battle) {
  while (b.hand.length < 6 && (b.pile.length || b.discard.length)) {
    if (!b.pile.length) {
      b.pile = shuffle(g, b.discard)
      b.discard = []
    }
    b.hand.push(b.pile.pop()!)
  }
}
const tierPools = [0, 1, 2].map((t) =>
  PARTNERS.flatMap((p, i) => (p.tier === t ? [i] : [])),
)
export function shopKind(g: Game) {
  const [common, rare] = ODDS[g.region]
  const chance = roll(g, 100)
  const pool = tierPools[chance < common ? 0 : chance < common + rare ? 1 : 2]
  return pool[roll(g, pool.length)]
}
export function price(g: Game, kind: number) {
  const discount = g.units.reduce(
    (d, u) => (u.kind === 0 ? Math.max(d, u.stars * 0.25) : d),
    0,
  )
  return Math.max(1, Math.ceil(PRICES[PARTNERS[kind].tier] * (1 - discount)))
}
function restock(g: Game) {
  g.shop = Array.from({ length: 3 }, (_, i) => {
    const slot = g.shop[i]
    return slot?.locked && slot.kind !== null
      ? slot
      : { kind: shopKind(g), locked: false }
  })
}
export const packCost = (g: Game) => 3 + 2 * g.packRolls
function createPacks(g: Game): Pack[] {
  const themes = shuffle(g, ['pair', 'run', 'realm'] as const)
  return themes.map((theme, n) => {
    const start = 2 + roll(g, theme === 'run' ? 11 : 13)
    const cards = Array.from(
      { length: 3 },
      (_, i): Card => ({
        id: g.nextId + n * 3 + i,
        rank:
          theme === 'pair'
            ? start
            : theme === 'run'
              ? start + i
              : 2 + roll(g, 13),
        suit: SUITS[roll(g, 4)],
        effect: theme === 'realm' ? REGION_EFFECTS[g.region] : 'plain',
        bonus: 0,
      }),
    )
    return { theme, cards }
  })
}
export function canBuy(g: Game, i: number) {
  const kind = g.shop[i]?.kind
  return (
    g.phase === 'tavern' &&
    kind != null &&
    g.coins >= price(g, kind) &&
    (g.units.length < E.roster ||
      g.units.filter((u) => u.kind === kind && u.stars === 1).length === 2)
  )
}
function enter(g: Game, node: number) {
  g.path.push(node)
  g.position = node
  const kind = NODES[node].type
  g.last = null
  if (kind === 'camp') {
    g.phase = 'camp'
    g.campUsed = false
    return
  }
  if (kind === 'tavern') {
    g.phase = 'tavern'
    restock(g)
    return
  }
  g.phase = 'battle'
  const swaps =
    3 + g.units.reduce((n, u) => n + (u.kind === 1 ? potency(u) : 0), 0)
  g.battle = {
    goal: target(g),
    mulligan: kind === 'boss',
    hand: [],
    pile: shuffle(
      g,
      g.deck.map((c) => c.id),
    ),
    discard: [],
    plays: 4,
    swaps,
    maxSwaps: swaps,
    sum: 0,
    previous: null,
    frozen: null,
  }
  refill(g, g.battle)
  applyHandRule(g, g.battle)
}
function resolveCards(g: Game, ids: number[], play: boolean) {
  const b = g.battle!
  const selected = new Set(ids)
  const cardsById = new Map(g.deck.map((c) => [c.id, c]))
  const removed = b.hand.filter((id) => selected.has(id))
  if (play) {
    const r = score(
      removed.map((id) => cardsById.get(id)!),
      g.units,
      context(g),
    )
    g.last = {
      title: r.type,
      chips: r.chips,
      mult: r.mult,
      triggers: r.triggers,
      points: r.total,
      allies: r.allies,
      lines: r.lines,
    }
    b.sum += r.total
    b.previous = r.type
    b.mulligan = false
    b.plays--
    g.peak = Math.max(g.peak, r.total)
    if (b.sum >= target(g)) {
      g.phase = 'spoils'
      const kind = NODES[currentNode(g)].type as keyof typeof REWARDS
      g.interest = Math.min(E.interestCap, Math.floor(g.coins / 5))
      const bounty =
        b.plays === 3
          ? g.units.reduce((n, u) => n + (u.kind === 7 ? 3 * potency(u) : 0), 0)
          : 0
      g.reward = REWARDS[kind] + b.plays + bounty
      g.last.lines.push(
        '战利 · 基础 ' +
          REWARDS[kind] +
          ' + 剩余出牌 ' +
          b.plays +
          ' + 赏金 ' +
          bounty,
      )
      g.victories++
      g.battle = null
      return
    }
    if (!b.plays) {
      g.phase = 'lost'
      g.battle = null
      return
    }
  } else {
    b.swaps--
    g.message = '已更换 ' + removed.length + ' 张手牌'
  }
  b.hand = b.hand.filter((id) => !selected.has(id))
  if (play && context(g).boss && g.region === 3 && b.hand.length) {
    const burned = b.hand.splice(roll(g, b.hand.length), 1)[0]
    removed.push(burned)
    g.last?.lines.push('灼风掠夺 · 额外弃置一张手牌')
  }
  // Draw from the old discard first so a swap cannot redraw itself while fresh cards remain.
  refill(g, b)
  b.discard.push(...removed)
  refill(g, b)
  applyHandRule(g, b)
}
export function step(previous: Game, action: Action): Game {
  // Invalid commands return the very same state, including its random cursor.
  const { phase } = previous
  const b = previous.battle
  if (
    action.type === 'mulligan' &&
    (phase !== 'battle' ||
      !b?.mulligan ||
      b.plays !== 4 ||
      !(b.pile.length + b.discard.length))
  )
    return previous
  if (
    action.type === 'return' &&
    (phase !== 'map' ||
      action.node === previous.position ||
      (action.node !== -1 && !previous.path.includes(action.node)))
  )
    return previous
  if (
    action.type === 'region' &&
    (phase !== 'map' ||
      !Number.isInteger(action.region) ||
      action.region < 0 ||
      action.region > previous.frontier ||
      action.region === previous.region)
  )
    return previous
  if (
    action.type === 'enter' &&
    (phase !== 'map' || !choices(previous).includes(action.node))
  )
    return previous
  if (action.type === 'play' || action.type === 'swap') {
    const ids = action.ids
    if (
      phase !== 'battle' ||
      !b ||
      !ids.length ||
      ids.length > 5 ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => b.hand.includes(id)) ||
      (action.type === 'swap' && !b.swaps)
    )
      return previous
    if (
      action.type === 'play' &&
      !allowedPlay(
        previous,
        previous.deck.filter((c) => ids.includes(c.id)),
      )
    )
      return previous
  }
  if (
    action.type === 'rerollPacks' &&
    (phase !== 'packs' || previous.coins < packCost(previous))
  )
    return previous
  if (action.type === 'claim' && phase !== 'spoils') return previous
  if (
    action.type === 'pack' &&
    (phase !== 'packs' || !previous.packs[action.index])
  )
    return previous
  if (action.type === 'leave' && phase !== 'camp' && phase !== 'tavern')
    return previous
  if (action.type === 'buy' && !canBuy(previous, action.index)) return previous
  if (
    action.type === 'lock' &&
    (phase !== 'tavern' || previous.shop[action.index]?.kind == null)
  )
    return previous
  if (
    action.type === 'sell' &&
    (phase !== 'tavern' || !previous.units[action.index])
  )
    return previous
  if (
    action.type === 'refresh' &&
    (phase !== 'tavern' ||
      previous.coins < E.refresh ||
      previous.shop.every((s) => s.locked))
  )
    return previous
  if (action.type === 'upgrade' || action.type === 'remove') {
    const upgrade = action.type === 'upgrade'
    const card = previous.deck.find((c) => c.id === action.id)
    if (
      phase !== 'camp' ||
      previous.campUsed ||
      !card ||
      previous.coins < (upgrade ? E.upgrade : E.remove) ||
      (!upgrade && previous.deck.length <= E.minDeck) ||
      (upgrade && card.effect === 'gold')
    )
      return previous
  }
  // Runs are bounded (27 cards, five allies, one encounter). Clone once per accepted player command.
  const g = structuredClone(previous)
  g.message = ''
  switch (action.type) {
    case 'mulligan': {
      const b = g.battle!
      const previousHand = b.hand
      b.hand = []
      refill(g, b)
      b.discard.push(...previousHand)
      refill(g, b)
      b.mulligan = false
      applyHandRule(g, b)
      g.message = '已免费重抽整手，常规换牌次数保留'
      break
    }
    case 'return':
      g.position = action.node
      break
    case 'region':
      moveRegion(g, action.region)
      break
    case 'enter':
      enter(g, action.node)
      break
    case 'play':
    case 'swap':
      resolveCards(g, action.ids, action.type === 'play')
      break
    case 'claim':
      g.coins += g.reward + g.interest
      g.reward = 0
      g.interest = 0
      if (NODES[currentNode(g)].type === 'boss') {
        g.phase = 'packs'
        g.packs = createPacks(g)
      } else g.phase = 'map'
      break
    case 'rerollPacks':
      g.coins -= packCost(g)
      g.packRolls++
      g.packs = createPacks(g)
      break
    case 'pack':
      g.deck.push(...g.packs[action.index].cards)
      g.nextId += 9
      g.packRolls = 0
      g.packs = []
      if (g.region === REGIONS.length - 1) g.phase = 'won'
      else {
        g.frontier = g.region + 1
        moveRegion(g, g.frontier)
        g.phase = 'map'
      }
      break
    case 'lock':
      g.shop[action.index].locked = !g.shop[action.index].locked
      break
    case 'refresh':
      g.coins -= E.refresh
      restock(g)
      g.message = '货架已刷新'
      break
    case 'buy': {
      const slot = g.shop[action.index]
      const kind = slot.kind!
      const paid = price(g, kind)
      g.coins -= paid
      const matching = g.units.filter((u) => u.kind === kind && u.stars === 1)
      if (matching.length === 2) {
        g.units = g.units.filter((u) => !matching.includes(u))
        g.units.push({
          kind,
          stars: 2,
          paid: paid + matching[0].paid + matching[1].paid,
        })
        g.message = PARTNERS[kind].name + ' 升为二星'
      } else {
        g.units.push({ kind, stars: 1, paid })
        g.message = PARTNERS[kind].name + ' 加入队伍'
      }
      slot.kind = null
      slot.locked = false
      break
    }
    case 'sell':
      g.coins += Math.floor(g.units[action.index].paid / 2)
      g.units.splice(action.index, 1)
      break
    case 'upgrade':
      g.deck.find((c) => c.id === action.id)!.effect = 'gold'
      g.coins -= E.upgrade
      g.campUsed = true
      break
    case 'remove':
      g.deck = g.deck.filter((c) => c.id !== action.id)
      g.coins -= E.remove
      g.campUsed = true
      break
    case 'leave':
      g.phase = 'map'
      break
  }
  return g
}
