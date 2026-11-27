import { describe, expect, it } from 'vitest'
import { DEFAULT_DATA, DEFAULT_INTERVAL_SEC, MAX_WINNERS, parseData } from './storage'
import { moveWinner, resolveLineup, setWinnerLabel, toggleWinner } from './winners'

const teams = Array.from({ length: 8 }, (_, i) => ({ id: `t${i}`, name: `Team ${i + 1}` }))

describe('parseData', () => {
  it('migrates the old single-winner format', () => {
    const d = parseData(JSON.stringify({ teams, winnerId: 't3', theme: 'red' }))
    expect(d.winners).toEqual([{ teamId: 't3', label: '' }])
    expect(d.theme).toBe('red')
    expect(d.intervalSec).toBe(DEFAULT_INTERVAL_SEC)
  })

  it('drops unknown / duplicated winners and keeps at most MAX_WINNERS', () => {
    const winners = ['t0', 'nope', 't1', 't0', 't2', 't3', 't4', 't5', 't6'].map((teamId) => ({
      teamId,
      label: `賞${teamId}`,
    }))
    const d = parseData(JSON.stringify({ teams, winners }))
    expect(d.winners.map((w) => w.teamId)).toEqual(['t0', 't1', 't2', 't3', 't4'])
    expect(d.winners).toHaveLength(MAX_WINNERS)
    expect(d.winners[0].label).toBe('賞t0')
  })

  it('validates intervalSec', () => {
    expect(parseData(JSON.stringify({ teams, intervalSec: 0 })).intervalSec).toBe(0)
    expect(parseData(JSON.stringify({ teams, intervalSec: 8 })).intervalSec).toBe(8)
    expect(parseData(JSON.stringify({ teams, intervalSec: -1 })).intervalSec).toBe(DEFAULT_INTERVAL_SEC)
    expect(parseData(JSON.stringify({ teams, intervalSec: '5' })).intervalSec).toBe(DEFAULT_INTERVAL_SEC)
  })

  it('falls back to defaults for broken data', () => {
    expect(parseData('{')).toEqual(DEFAULT_DATA)
    expect(parseData(null)).toEqual(DEFAULT_DATA)
  })
})

describe('winners helpers', () => {
  it('toggles winners in selection order up to the limit', () => {
    let w = toggleWinner([], 't2')
    w = toggleWinner(w, 't0')
    expect(w.map((x) => x.teamId)).toEqual(['t2', 't0'])
    w = toggleWinner(w, 't2')
    expect(w.map((x) => x.teamId)).toEqual(['t0'])
    for (const id of ['t1', 't3', 't4', 't5', 't6']) w = toggleWinner(w, id)
    expect(w.map((x) => x.teamId)).toEqual(['t0', 't1', 't3', 't4', 't5'])
  })

  it('moves winners within bounds', () => {
    const w = ['t0', 't1', 't2'].map((teamId) => ({ teamId, label: '' }))
    expect(moveWinner(w, 't2', -1).map((x) => x.teamId)).toEqual(['t0', 't2', 't1'])
    expect(moveWinner(w, 't0', 1).map((x) => x.teamId)).toEqual(['t1', 't0', 't2'])
    expect(moveWinner(w, 't0', -1).map((x) => x.teamId)).toEqual(['t0', 't1', 't2'])
    expect(moveWinner(w, 't2', 1).map((x) => x.teamId)).toEqual(['t0', 't1', 't2'])
  })

  it('resolves the lineup with labels and skips deleted teams', () => {
    let w = toggleWinner(toggleWinner([], 't1'), 'gone')
    w = setWinnerLabel(w, 't1', '  最優秀賞 ')
    expect(resolveLineup(teams, w)).toEqual([{ team: teams[1], label: '最優秀賞' }])
  })
})
