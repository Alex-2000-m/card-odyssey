import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeSave, encodeSave } from '../src/game/save'
import { simulate } from './expedition'

test('128 个种子完整远征；每一步可读档，固定种子可重现', () => {
  const stops = [0, 0, 0, 0, 0, 0]
  let example = ''
  for (let i = 0; i < 128; i++) {
    const seed = 'atlas-' + i
    const end = simulate(seed, true, (g) =>
      assert.ok(
        decodeSave(encodeSave(g)),
        seed + ' / ' + g.phase + ' / ' + g.region,
      ),
    )
    stops[end.phase === 'won' ? 5 : end.region]++
    if (!example && end.phase === 'won') example = seed
  }
  assert.ok(stops[5] > 0)
  assert.deepEqual(simulate(example), simulate(example))
  const hoard = Array.from({ length: 128 }, (_, i) =>
    simulate('atlas-' + i, false),
  ).filter((g) => g.phase === 'won').length
  console.info(
    '128 seeds · losses by region / wins:',
    stops,
    '· first winning seed:',
    example,
    '· no-hire wins:',
    hoard,
  )
})
