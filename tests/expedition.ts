import {
  allowedPlay,
  canBuy,
  choices,
  context,
  newGame,
  step,
  target,
  type Action,
  type Game,
} from '../src/game/engine'
import { score } from '../src/game/scoring'

// Only data visible to the player is used. Never peek at the draw pile or RNG cursor.
export function chooseAction(g: Game, invest = true): Action {
  switch (g.phase) {
    case 'map':
      return {
        type: 'enter',
        node: [4, 2, 0, 1, 3].find((n) => choices(g).includes(n))!,
      }
    case 'battle': {
      const b = g.battle!,
        cards = b.hand.map((id) => g.deck.find((c) => c.id === id)!)
      const ctx = context(g)
      let best: number[] = [],
        points = -1,
        keepers: number[] = []
      for (let mask = 1; mask < (1 << cards.length) - 1; mask++) {
        const pick = cards.filter((_, i) => mask & (1 << i))
        if (!allowedPlay(g, pick)) continue
        const result = score(pick, g.units, ctx, false)
        if (result.total > points) {
          points = result.total
          best = pick.map((c) => c.id)
          keepers = result.scoring
        }
      }
      if (!best.length) throw new Error('无合法手牌')
      if (
        b.swaps &&
        points < Math.min((target(g) - b.sum) / b.plays, target(g) * 0.45)
      ) {
        const pool = cards.filter((c) => !keepers.includes(c.id)).slice(0, 5)
        if (pool.length) return { type: 'swap', ids: pool.map((c) => c.id) }
      }
      return { type: 'play', ids: best }
    }
    case 'tavern': {
      if (invest) {
        const priority = [11, 5, 2, 10, 3, 4, 6, 9, 8, 1, 7, 0]
        const available = g.shop
          .map((s, index) => ({ index, kind: s.kind }))
          .filter((s) => s.kind !== null && canBuy(g, s.index))
        available.sort(
          (a, b) => priority.indexOf(a.kind!) - priority.indexOf(b.kind!),
        )
        if (available.length) return { type: 'buy', index: available[0].index }
        if (g.coins >= 20 && g.units.length < 5) return { type: 'refresh' }
      }
      return { type: 'leave' }
    }
    case 'camp':
      return { type: 'leave' }
    case 'spoils':
      return { type: 'claim' }
    case 'packs':
      return {
        type: 'pack',
        index: g.packs.findIndex((p) => p.theme === 'realm'),
      }
    default:
      throw new Error('远征已经结束')
  }
}
export function simulate(
  seed: string,
  invest = true,
  visit?: (g: Game) => void,
) {
  let g = newGame(seed)
  for (let n = 0; n < 300; n++) {
    visit?.(g)
    if (g.phase === 'won' || g.phase === 'lost') return g
    const next = step(g, chooseAction(g, invest))
    if (next === g)
      throw new Error('非法测试策略 · ' + g.phase + ' · ' + g.seed)
    g = next
  }
  throw new Error('远征超过 300 步')
}
