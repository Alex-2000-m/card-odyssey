// A nonzero xorshift32 state is the entire random cursor stored in a run.
export function seedHash(text: string) {
  let value = 2166136261
  for (const c of text) value = Math.imul(value ^ c.charCodeAt(0), 16777619)
  return value >>> 0 || 1
}
export function roll(cursor: { rng: number }, max: number) {
  let x = cursor.rng
  x ^= x << 13
  x ^= x >>> 17
  x ^= x << 5
  cursor.rng = x >>> 0
  return Math.floor((cursor.rng / 0x100000000) * max)
}
export function shuffle<T>(cursor: { rng: number }, items: readonly T[]) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = roll(cursor, i + 1)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
