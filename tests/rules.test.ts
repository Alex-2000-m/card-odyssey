import test from 'node:test'
import assert from 'node:assert/strict'
import {
  HANDS,
  ODDS,
  PARTNERS,
  SUITS,
  type Card,
  type Hand,
  type Unit,
} from '../src/game/data'
import {
  allowedPlay,
  canBuy,
  context,
  newGame,
  packCost,
  price,
  shopKind,
  step,
} from '../src/game/engine'
import { classify, score } from '../src/game/scoring'
import { decodeSave, encodeSave } from '../src/game/save'

const make = (ranks: number[], flush = false): Card[] =>
  ranks.map((rank, i) => ({
    id: i + 1,
    rank,
    suit: SUITS[flush ? 0 : i % 4],
    effect: 'plain',
    bonus: 0,
  }))
const unit = (kind: number, stars: 1 | 2 = 1, paid = 5): Unit => ({
  kind,
  stars,
  paid,
})
const plain = { region: 0, boss: false, previous: null, coins: 5, turn: 0 }
const patterns: Record<Hand, number[]> = {
  high: [2, 4, 7],
  pair: [5, 9, 5, 2],
  two: [2, 9, 2, 9, 4],
  three: [4, 4, 4, 5],
  straight: [14, 2, 4, 3, 5],
  flush: [3, 7, 10, 11, 13],
  full: [2, 2, 2, 7, 7],
  four: [3, 3, 2, 3, 3],
  sf: [6, 7, 8, 9, 10],
  five: [7, 7, 7, 7, 7],
}
for (const [type, ranks] of Object.entries(patterns))
  test('牌型与计分牌 · ' + HANDS[type as Hand][0], () => {
    const cards = make(ranks, type === 'sf' || type === 'flush')
    const result = classify(cards)
    assert.equal(result.type, type)
    const expected: Partial<Record<Hand, number[]>> = {
      high: [3],
      pair: [1, 3],
      two: [1, 2, 3, 4],
      three: [1, 2, 3],
      four: [1, 2, 4, 5],
    }
    assert.deepEqual(
      result.scoring.map((c) => c.id),
      expected[type as Hand] ?? cards.map((c) => c.id),
    )
  })
test('单次触发、回响、二星、逐牌加成和整手乘法按顺序结算', () => {
  const cards = make([7, 7])
  cards[0].effect = 'echo'
  cards[1].effect = 'fire'
  const r = score(
    cards,
    [unit(2), unit(3, 2), unit(4), unit(8), unit(11)],
    plain,
  )
  assert.equal(r.triggers, 4)
  assert.equal(r.chips, 10 + 4 * (7 + 25))
  assert.equal(r.mult, (2 + 3 + 9) * 1.5 ** 4 * 2)
  assert.equal(r.total, Math.floor(r.chips * r.mult))
  assert.equal(r.lines.length, 5)
  const star = make([12])
  star[0].effect = 'star'
  assert.equal(
    score(star, [unit(9)], plain).total,
    Math.floor((5 + 30) * 1.4 ** 3),
  )
  const grow = make([14])
  grow[0].effect = 'growth'
  assert.equal(score(grow, [], plain).chips, 21)
})
function boss(region: number) {
  const g = newGame('boss-' + region)
  g.region = region
  g.frontier = region
  g.otherPaths = g.otherPaths.map((_, i) => (i < region ? [0, 2, 4] : []))
  g.path = [0, 2]
  g.nextId += 9 * region
  return step(g, { type: 'enter', node: 4 })
}
test('五个地区领主的规则分别作用于其指定阶段', () => {
  const gold = make([3])
  gold[0].effect = 'gold'
  assert.equal(score(gold, [], { ...plain, boss: true }).chips, 5)
  assert.equal(score(gold, [], plain).chips, 11)
  const pair = make([8, 8])
  const f = { ...plain, boss: true, region: 1, previous: 'pair' as Hand }
  assert.equal(
    score(pair, [], f).mult,
    score(pair, [], { ...f, previous: null }).mult / 2,
  )
  const ice = boss(2),
    id = ice.battle!.frozen!
  assert.ok(ice.battle!.hand.includes(id))
  assert.equal(step(ice, { type: 'play', ids: [id] }), ice)
  const swapped = step(ice, { type: 'swap', ids: [id] })
  assert.ok(swapped.battle!.hand.includes(swapped.battle!.frozen!))
  const fire = boss(3),
    first = step(fire, { type: 'play', ids: [fire.battle!.hand[0]] })
  assert.equal(first.battle!.discard.length, 2)
  const voidRun = boss(4)
  voidRun.battle!.previous = 'high'
  voidRun.battle!.plays = 3
  const c = voidRun.deck.find((c) => c.id === voidRun.battle!.hand[0])!
  assert.equal(allowedPlay(voidRun, [c]), false)
})
test('全手只有高牌可用时，命运封禁有确定性解锁', () => {
  const g = boss(4)
  g.deck = make([2, 4, 6, 8, 10, 12])
  g.battle!.hand = [1, 2, 3, 4, 5, 6]
  g.battle!.pile = []
  g.battle!.discard = []
  const next = step(g, { type: 'play', ids: [1] })
  assert.equal(next.battle!.previous, null)
  assert.ok(allowedPlay(next, [next.deck[0]]))
})
test('初始牌库、弃牌重洗、不可重复出牌和非法指令不消费随机数', () => {
  const g = step(newGame('recycle'), { type: 'enter', node: 0 })
  assert.equal(g.deck.length, 12)
  assert.equal(g.battle!.hand.length, 6)
  const id = g.battle!.hand[0]
  assert.equal(step(g, { type: 'play', ids: [id, id] }), g)
  assert.equal(step(g, { type: 'enter', node: 0 }), g)
  let x = g
  for (let i = 0; i < 3; i++)
    x = step(x, { type: 'swap', ids: x.battle!.hand.slice(0, 5) })
  assert.equal(x.battle!.swaps, 0)
  assert.equal(step(x, { type: 'swap', ids: [x.battle!.hand[0]] }), x)
  assert.deepEqual(
    [...x.battle!.hand, ...x.battle!.discard, ...x.battle!.pile].sort(
      (a, b) => a - b,
    ),
    g.deck.map((c) => c.id),
  )
})
function tavern() {
  const g = newGame('rolls')
  g.path = [0]
  g.coins = 80
  return step(g, { type: 'enter', node: 2 })
}
test('各地区酒馆稀有度符合独立抽样权重', () => {
  for (let region = 0; region < 5; region++) {
    const g = newGame('odds')
    g.region = region
    const counts = [0, 0, 0]
    for (let i = 0; i < 20000; i++) counts[PARTNERS[shopKind(g)].tier]++
    counts.forEach((n, t) =>
      assert.ok(Math.abs(n / 200 - ODDS[region][t]) < 1.4),
    )
  }
})
test('刷新费用、跨店锁定、缺钱、售罄和满编二星的实付成本', () => {
  let g = tavern()
  g.shop = [
    { kind: 6, locked: false },
    { kind: 4, locked: true },
    { kind: 11, locked: false },
  ]
  g.units = [unit(6), unit(6), unit(0, 1, 9), unit(1), unit(3)]
  const fresh = step(g, { type: 'refresh' })
  assert.deepEqual(fresh.shop[1], g.shop[1])
  assert.equal(fresh.coins, 78)
  assert.equal(canBuy(g, 2), false)
  assert.equal(canBuy(g, 0), true)
  assert.equal(price(g, 6), 4)
  const bought = step(g, { type: 'buy', index: 0 })
  assert.deepEqual(bought.units.at(-1), unit(6, 2, 14))
  assert.equal(bought.units.length, 4)
  assert.equal(step(bought, { type: 'buy', index: 0 }), bought)
  const sold = step(bought, { type: 'sell', index: 3 })
  assert.equal(sold.coins, 83)
  g = step(g, { type: 'leave' })
  g.region = 1
  g.path = [0]
  assert.deepEqual(step(g, { type: 'enter', node: 2 }).shop[1], {
    kind: 4,
    locked: true,
  })
  g = tavern()
  g.coins = 1
  assert.equal(step(g, { type: 'refresh' }), g)
  assert.equal(step(g, { type: 'buy', index: 0 }), g)
})
test('胜利只结算一次，利息按奖励前余额封顶，余手与赏金独立', () => {
  let g = step(newGame('win'), { type: 'enter', node: 0 })
  g.coins = 29
  g.units = [unit(7)]
  g.battle!.sum = g.battle!.goal - 1
  g = step(g, { type: 'play', ids: [g.battle!.hand[0]] })
  assert.equal(g.interest, 5)
  assert.equal(g.reward, 10)
  const after = step(g, { type: 'claim' })
  assert.equal(after.coins, 44)
  assert.equal(step(after, { type: 'claim' }), after)
  assert.equal(step(after, { type: 'enter', node: 0 }), after)
})
test('卡包三类各一，递增刷新费，三张入库，存档后不可重领', () => {
  let g = boss(0)
  g.coins = 60
  g.battle!.sum = g.battle!.goal - 1
  g = step(g, { type: 'play', ids: [g.battle!.hand[0]] })
  g = step(g, { type: 'claim' })
  const before = g.coins
  for (const cost of [3, 5, 7]) {
    assert.equal(packCost(g), cost)
    g = step(g, { type: 'rerollPacks' })
    assert.ok(decodeSave(encodeSave(g)))
  }
  assert.equal(g.coins, before - 15)
  assert.deepEqual(g.packs.map((p) => p.theme).sort(), ['pair', 'realm', 'run'])
  const pair = g.packs.find((p) => p.theme === 'pair')!
  assert.equal(new Set(pair.cards.map((c) => c.rank)).size, 1)
  const run = g.packs.find((p) => p.theme === 'run')!
  assert.equal(run.cards[2].rank - run.cards[0].rank, 2)
  const after = step(g, { type: 'pack', index: 0 })
  assert.equal(after.deck.length, 15)
  assert.equal(new Set(after.deck.map((c) => c.id)).size, 15)
  assert.equal(after.region, 1)
  assert.equal(step(after, { type: 'pack', index: 0 }), after)
})
test('营地限一次，黄金覆盖、免费删牌和牌库下限', () => {
  const g = newGame('camp')
  g.path = [0]
  const camp = step(g, { type: 'enter', node: 3 })
  const up = step(camp, { type: 'upgrade', id: 1 })
  assert.equal(up.deck[0].effect, 'gold')
  assert.equal(up.coins, 1)
  assert.equal(step(up, { type: 'remove', id: 1 }), up)
  const cut = step(camp, { type: 'remove', id: 1 })
  assert.equal(cut.deck.length, 11)
  assert.equal(cut.coins, 5)
  camp.deck = camp.deck.slice(0, 6)
  assert.equal(step(camp, { type: 'remove', id: 1 }), camp)
})
test('版本迁移、损坏存档和阶段一致性', () => {
  const g = step(newGame('save'), { type: 'enter', node: 0 })
  assert.deepEqual(decodeSave(encodeSave(g)), g)
  assert.deepEqual(
    decodeSave(
      JSON.stringify({
        ...g,
        version: 1,
        gold: g.coins,
        coins: undefined,
        message: undefined,
      }),
    ),
    g,
  )
  for (const raw of [
    'null',
    '{',
    'x'.repeat(65537),
    JSON.stringify({ ...g, version: 20 }),
    JSON.stringify({ ...g, coins: -1 }),
    JSON.stringify({ ...g, path: [0, 0] }),
    JSON.stringify({ ...g, battle: { ...g.battle, pile: g.battle!.hand } }),
  ])
    assert.equal(decodeSave(raw), null)
})
test('四次无效进攻耗尽即败，结算存档可恢复', () => {
  let g = boss(4)
  for (let i = 0; i < 4; i++) {
    // Choose the weakest legal hand each time.
    const cards = g.battle!.hand.map((id) => g.deck.find((c) => c.id === id)!)
    const options: Card[][] = []
    for (let m = 1; m < 64; m++) {
      const pick = cards.filter((_, i) => m & (1 << i))
      if (pick.length <= 5 && allowedPlay(g, pick)) options.push(pick)
    }
    options.sort(
      (a, b) => score(a, [], context(g)).total - score(b, [], context(g)).total,
    )
    g = step(g, { type: 'play', ids: options[0].map((c) => c.id) })
  }
  assert.equal(g.phase, 'lost')
  assert.ok(decodeSave(encodeSave(g)))
})
