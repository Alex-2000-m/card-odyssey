import test from 'node:test'
import assert from 'node:assert/strict'
import { choices, newGame, step } from '../src/game/engine'
import { decodeSave, encodeSave } from '../src/game/save'
import { chooseAction } from './expedition'

test('从唯一出发地遍历五境全部 25 个据点，折返不会重复结算', () => {
  let cleared = false
  for (let seed = 0; seed < 32 && !cleared; seed++) {
    let g = newGame('all-roads-' + seed)
    assert.equal(g.position, -1)
    assert.deepEqual(choices(g), [0, 1])
    for (let i = 0; i < 350 && g.phase !== 'lost' && g.phase !== 'won'; i++) {
      if (g.phase === 'map') {
        const open = choices(g)
        const dest = [0, 2, 1, 3, 4].find((n) => open.includes(n))!
        if (g.path.length === 1) {
          const before = g
          g = step(g, { type: 'return', node: -1 })
          assert.equal(g.rng, before.rng)
          assert.equal(g.coins, before.coins)
          assert.equal(step(g, { type: 'enter', node: before.path[0] }), g)
          assert.ok(choices(g).includes(1))
        }
        g = step(g, { type: 'enter', node: dest })
      } else g = step(g, chooseAction(g))
      assert.ok(decodeSave(encodeSave(g)))
    }
    if (g.phase === 'won') {
      cleared = true
      assert.equal(g.victories, 15)
      assert.equal(g.otherPaths.flat().length + g.path.length, 25)
    }
  }
  assert.ok(cleared)
})
test('跨境回访可补探往日支路并返回，V2 存档保留当前路线', () => {
  let g = newGame('atlas-0')
  for (let i = 0; i < 100 && g.region === 0 && g.phase !== 'lost'; i++)
    g = step(g, chooseAction(g))
  assert.equal(g.region, 1)
  const prior = g
  const old = {
    ...g,
    version: 2,
    position: undefined,
    frontier: undefined,
    otherPaths: undefined,
  }
  const migrated = decodeSave(JSON.stringify(old))!
  assert.equal(migrated.frontier, 1)
  assert.equal(migrated.seed, g.seed)
  assert.equal(migrated.coins, g.coins)
  g = step(g, { type: 'region', region: 0 })
  assert.deepEqual(g.path, [0, 2, 4])
  assert.deepEqual(choices(g), [1, 3])
  assert.equal(step(g, { type: 'enter', node: 4 }), g)
  assert.ok(decodeSave(encodeSave(g)))
  g = step(g, { type: 'region', region: 1 })
  assert.equal(g.coins, prior.coins)
  assert.equal(g.rng, prior.rng)
  assert.deepEqual(g.path, prior.path)
})
test('Boss 起手重抽一次，保留出牌和换牌次数，读档不能重置', () => {
  let g = newGame('mulligan')
  g.path = [0, 2]
  g = step(g, { type: 'enter', node: 4 })
  const before = g.battle!
  const draw = step(g, { type: 'mulligan' })
  const b = draw.battle!
  assert.equal(b.plays, 4)
  assert.equal(b.swaps, before.swaps)
  assert.equal(b.mulligan, false)
  assert.ok(b.hand.every((id) => !before.hand.includes(id)))
  const saved = decodeSave(encodeSave(draw))!
  assert.equal(step(saved, { type: 'mulligan' }), saved)
  const played = step(g, { type: 'play', ids: [before.hand[0]] })
  assert.equal(step(played, { type: 'mulligan' }), played)
  const town = step(newGame('town'), { type: 'enter', node: 0 })
  assert.equal(step(town, { type: 'mulligan' }), town)
})
