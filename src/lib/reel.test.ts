import { describe, expect, it } from 'vitest'
import { buildReel, spinProgress, spinVelocity, VISIBLE_PAD, VISIBLE_ROWS, visibleAtTarget } from './reel'
import type { Team } from './storage'

function mulberry32(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const makeTeams = (n: number): Team[] =>
  Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: `Team ${i + 1}` }))

describe('buildReel', () => {
  for (const n of [1, 2, 3, 7, 25, 50]) {
    it(`always stops on the winner (${n} teams)`, () => {
      const teams = makeTeams(n)
      for (let seed = 1; seed <= 40; seed++) {
        const winner = teams[seed % n]
        const reel = buildReel(teams, winner.id, { rng: mulberry32(seed) })

        // 停止位置は必ず発表チーム
        expect(reel.items[reel.targetIndex].team.id).toBe(winner.id)
        // 開始・停止どちらでも上下に VISIBLE_PAD 行ずつ見える
        expect(reel.startIndex).toBe(VISIBLE_PAD)
        expect(reel.items.length).toBe(reel.targetIndex + VISIBLE_PAD + 1)
        // 十分な距離を回る
        expect(reel.targetIndex - reel.startIndex).toBeGreaterThanOrEqual(50)
        // 回転中に全チームが流れる
        const passed = new Set(
          reel.items.slice(reel.startIndex, reel.targetIndex + 1).map((it) => it.team.id),
        )
        expect(passed.size).toBe(n)
        // 隣り合う行が同じチームにならない
        if (n > 1) {
          for (let i = 1; i < reel.items.length; i++) {
            expect(reel.items[i].team.id).not.toBe(reel.items[i - 1].team.id)
          }
        }
        // key はユニーク
        expect(new Set(reel.items.map((it) => it.key)).size).toBe(reel.items.length)
      }
    })
  }

  it('continues seamlessly from the previous result (from)', () => {
    for (const n of [2, 3, 7, 25, 50]) {
      const teams = makeTeams(n)
      for (let seed = 1; seed <= 30; seed++) {
        const rng = mulberry32(seed)
        const first = buildReel(teams, teams[seed % n].id, { rng })
        const from = visibleAtTarget(first)
        // 1チーム目を除いた残りから次を選ぶ
        const pool = teams.filter((t) => t.id !== teams[seed % n].id)
        const winner = pool[(seed * 7) % pool.length]
        const reel = buildReel(pool, winner.id, { rng, from })

        // 開始時の見た目は前回の停止画面と同じ
        expect(reel.items.slice(0, VISIBLE_ROWS).map((it) => it.team.id)).toEqual(from.map((t) => t.id))
        expect(reel.startIndex).toBe(VISIBLE_PAD)
        expect(reel.items[reel.startIndex].team.id).toBe(teams[seed % n].id)
        // 停止位置は次の発表チームで、下に VISIBLE_PAD 行残る
        expect(reel.items[reel.targetIndex].team.id).toBe(winner.id)
        expect(reel.items.length).toBe(reel.targetIndex + VISIBLE_PAD + 1)
        expect(reel.targetIndex - reel.startIndex).toBeGreaterThanOrEqual(50)
        // 前回の画面より後ろには発表済みのチームが出てこない
        for (const it of reel.items.slice(VISIBLE_ROWS)) {
          expect(it.team.id).not.toBe(teams[seed % n].id)
        }
        if (pool.length > 1) {
          for (let i = 1; i < reel.items.length; i++) {
            expect(reel.items[i].team.id).not.toBe(reel.items[i - 1].team.id)
          }
        }
        expect(new Set(reel.items.map((it) => it.key)).size).toBe(reel.items.length)
      }
    }
  })

  it('runs a full multi-round announcement (5 winners)', () => {
    for (const n of [5, 6, 12, 50]) {
      const teams = makeTeams(n)
      const winners = [teams[n - 1], teams[0], teams[Math.floor(n / 2)], teams[1], teams[n - 2]]
      const rng = mulberry32(n)
      let reel = buildReel(teams, winners[0].id, { rng })
      expect(reel.items[reel.targetIndex].team.id).toBe(winners[0].id)
      for (let r = 1; r < winners.length; r++) {
        const announced = new Set(winners.slice(0, r).map((w) => w.id))
        const pool = teams.filter((t) => !announced.has(t.id))
        reel = buildReel(pool, winners[r].id, { rng, from: visibleAtTarget(reel) })
        expect(reel.items[reel.targetIndex].team.id).toBe(winners[r].id)
        for (const it of reel.items.slice(VISIBLE_ROWS)) expect(announced.has(it.team.id)).toBe(false)
      }
    }
  })

  it('rejects a from with the wrong number of rows', () => {
    const teams = makeTeams(3)
    expect(() => buildReel(teams, 't0', { from: teams })).toThrow()
  })

  it('throws when the winner is missing', () => {
    expect(() => buildReel(makeTeams(3), 'nope')).toThrow()
    expect(() => buildReel([], 'nope')).toThrow()
  })
})

describe('spinProgress', () => {
  it('goes from 0 to 1 monotonically', () => {
    expect(spinProgress(0)).toBe(0)
    expect(spinProgress(1)).toBe(1)
    let prev = 0
    for (let i = 1; i <= 1000; i++) {
      const v = spinProgress(i / 1000)
      expect(v).toBeGreaterThanOrEqual(prev)
      prev = v
    }
    expect(prev).toBeCloseTo(1, 10)
  })

  it('is continuous at the ramp boundary and matches its derivative', () => {
    const h = 1e-6
    for (const t of [0.03, 0.06, 0.2, 0.5, 0.9]) {
      const numeric = (spinProgress(t + h) - spinProgress(t - h)) / (2 * h)
      expect(spinVelocity(t)).toBeCloseTo(numeric, 3)
    }
  })
})
