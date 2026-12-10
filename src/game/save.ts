import { z } from 'zod'
import {
  EFFECTS,
  HANDS,
  NODES,
  PARTNERS,
  SUITS,
  REWARDS,
  REGIONS,
  ECONOMY,
  PRICES,
  potency,
} from './data'
import type { Game } from './engine'
import { currentNode, reachableSites, target } from './engine'

export const SAVE_KEY = 'card-odyssey:expedition'
const int = (max: number, min = 0) => z.number().int().min(min).max(max)
const id = int(57, 1)
const earlyGoals = [
  [130, 200, 350],
  [280, 420, 680],
  [460, 710, 1080],
  [650, 1000, 1650],
  [900, 1450, 2350],
]
const ids = z.array(id).max(27)
const card = z.object({
  id,
  rank: int(14, 2),
  suit: z.enum(SUITS),
  effect: z.enum(EFFECTS),
  bonus: int(999),
})
const handType = z.enum(
  Object.keys(HANDS) as [keyof typeof HANDS, ...(keyof typeof HANDS)[]],
)
const schema = z.object({
  version: z.literal(3),
  seed: z.string().min(1).max(64),
  rng: int(0xffffffff, 1),
  phase: z.enum([
    'map',
    'battle',
    'spoils',
    'packs',
    'tavern',
    'camp',
    'lost',
    'won',
  ]),
  region: int(4),
  path: z.array(int(4)).max(5),
  position: int(4, -1),
  frontier: int(4),
  otherPaths: z.array(z.array(int(4)).max(5)).length(5),
  coins: int(10000),
  deck: z.array(card).min(6).max(27),
  nextId: int(58, 13),
  units: z
    .array(
      z.object({
        kind: int(11),
        paid: int(45, 1),
        stars: z.union([z.literal(1), z.literal(2)]),
      }),
    )
    .max(5),
  shop: z
    .array(z.object({ kind: int(11).nullable(), locked: z.boolean() }))
    .max(3),
  packs: z
    .array(
      z.object({
        theme: z.enum(['pair', 'run', 'realm']),
        cards: z.array(card).length(3),
      }),
    )
    .max(3),
  battle: z
    .object({
      goal: int(10000, 1),
      hand: ids.length(6),
      pile: ids,
      discard: ids,
      plays: int(4, 1),
      swaps: int(18),
      maxSwaps: int(18, 3),
      mulligan: z.boolean(),
      frozen: id.nullable(),
      sum: int(100000),
      previous: handType.nullable(),
    })
    .nullable(),
  last: z
    .object({
      title: handType,
      chips: int(1000000, 1),
      mult: z.number().positive().max(1000000),
      points: int(1e10, 1),
      triggers: int(40, 1),
      lines: z.array(z.string().max(140)).max(20),
      allies: z.array(z.string().max(16)).max(6),
    })
    .nullable(),
  reward: int(60),
  interest: int(5),
  packRolls: int(100),
  campUsed: z.boolean(),
  victories: int(25),
  peak: int(1e10),
  message: z.string().max(100),
})
function coherent(g: Game) {
  const node = currentNode(g)
  const kind = NODES[node].type
  const fighting = ['town', 'elite', 'boss'].includes(kind)
  if (g.region > g.frontier || g.otherPaths[g.region].length) return false
  for (let i = 0; i < REGIONS.length; i++) {
    const history = i === g.region ? g.path : g.otherPaths[i]
    if (i > g.frontier && history.length) return false
    if (i < g.frontier && !history.includes(4)) return false
    if (
      history.some(
        (node, j) => !reachableSites(history.slice(0, j)).includes(node),
      )
    )
      return false
  }
  if (g.position !== -1 && !g.path.includes(g.position)) return false
  if (g.phase !== 'map' && (g.position !== g.path.at(-1) || !g.path.length))
    return false
  if (g.phase === 'map' && g.region === g.frontier && g.path.includes(4))
    return false
  if ((g.phase === 'battle') !== Boolean(g.battle)) return false
  if (['battle', 'spoils', 'lost'].includes(g.phase) && !fighting) return false
  if (
    (g.phase === 'tavern' && (kind !== 'tavern' || g.shop.length !== 3)) ||
    (g.phase === 'camp' && kind !== 'camp')
  )
    return false
  if (
    (g.shop.length !== 0 && g.shop.length !== 3) ||
    g.shop.some((s) => s.locked && s.kind === null)
  )
    return false
  if (
    (g.phase === 'packs' && (kind !== 'boss' || g.packs.length !== 3)) ||
    (g.phase !== 'packs' && g.packs.length)
  )
    return false
  if (
    (g.phase === 'won' && (g.region !== 4 || kind !== 'boss')) ||
    new Set(g.packs.map((p) => p.theme)).size !== g.packs.length
  )
    return false
  if (g.phase === 'spoils') {
    const base = REWARDS[kind as keyof typeof REWARDS]
    const bounty = g.units.reduce(
      (n, u) => n + (u.kind === 7 ? 3 * potency(u) : 0),
      0,
    )
    if (
      g.reward < base ||
      (g.reward > base + 2 && g.reward !== base + 3 + bounty) ||
      g.interest !== Math.min(ECONOMY.interestCap, Math.floor(g.coins / 5))
    )
      return false
  } else if (g.reward || g.interest) return false
  const all = [...g.deck, ...g.packs.flatMap((p) => p.cards)]
  if (
    new Set(all.map((c) => c.id)).size !== all.length ||
    g.deck.some((c) => c.id >= g.nextId) ||
    g.packs.some((p) =>
      p.cards.some((c) => c.id < g.nextId || c.id >= g.nextId + 9),
    )
  )
    return false
  const cleared = g.frontier + Number(g.phase === 'won')
  if (
    g.nextId !== 13 + 9 * cleared ||
    g.deck.length > 12 + 3 * cleared ||
    (g.packRolls && g.phase !== 'packs')
  )
    return false
  if (g.units.some((u) => u.paid > PRICES[PARTNERS[u.kind].tier] * potency(u)))
    return false
  if (g.battle) {
    const b = g.battle
    if (b.mulligan && (kind !== 'boss' || b.plays !== 4)) return false
    const tier = kind === 'boss' ? 2 : kind === 'elite' ? 1 : 0
    if (
      b.goal !== REGIONS[g.region].targets[tier] &&
      b.goal !== earlyGoals[g.region][tier]
    )
      return false
    const piles = [...b.hand, ...b.pile, ...b.discard]
    const keys = new Set(piles)
    if (
      b.maxSwaps !==
        3 + g.units.reduce((n, u) => n + (u.kind === 1 ? potency(u) : 0), 0) ||
      b.swaps > b.maxSwaps
    )
      return false
    if (
      g.region === 2 && kind === 'boss'
        ? !b.hand.includes(b.frozen ?? -1)
        : b.frozen !== null
    )
      return false
    if (
      b.sum >= target(g) ||
      (b.plays === 4 && b.previous !== null) ||
      piles.length !== g.deck.length ||
      keys.size !== piles.length ||
      !g.deck.every((c) => keys.has(c.id))
    )
      return false
  }
  return PARTNERS.every(
    (_, kind) =>
      g.units.filter((u) => u.kind === kind && u.stars === 1).length < 3,
  )
}
export function decodeSave(raw: string): Game | null {
  if (raw.length > 65536) return null
  try {
    const value = JSON.parse(raw)
    // V1 stored the coin balance under “gold” and had no saved status message.
    if (value?.version === 1)
      Object.assign(value, { version: 2, coins: value.gold, message: '' })
    if (
      value?.version === 2 &&
      value.battle &&
      value.battle.goal === undefined
    ) {
      // Keep encounters already in progress at their original release difficulty.
      const node = Array.isArray(value.path) ? value.path.at(-1) : undefined
      value.battle.goal =
        earlyGoals[value.region]?.[node === 4 ? 2 : node === 1 ? 1 : 0]
    }
    if (
      value?.version === 2 &&
      Number.isInteger(value.region) &&
      Array.isArray(value.path)
    ) {
      // Older runs only retained the current realm. Settle archived realms once to prevent duplicate rewards.
      value.frontier = value.region
      value.position = value.path.at(-1) ?? -1
      if (value.battle)
        value.battle.mulligan = value.position === 4 && value.battle.plays === 4
      value.otherPaths = REGIONS.map((_, i) =>
        i < value.region ? [0, 1, 2, 3, 4] : [],
      )
      value.version = 3
    }
    const parsed = schema.safeParse(value)
    return parsed.success && coherent(parsed.data) ? parsed.data : null
  } catch {
    return null
  }
}
export function encodeSave(game: Game) {
  return JSON.stringify(game)
}
