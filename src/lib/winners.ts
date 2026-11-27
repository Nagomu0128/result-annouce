import { MAX_LABEL_LENGTH, MAX_WINNERS, type Team, type Winner } from './storage'

/** 発表順に並んだ受賞チーム（チーム情報つき） */
export type LineupEntry = { team: Team; label: string }

/** 選択済みなら外し、未選択なら末尾（= 最後に発表）に加える。上限を超える場合はそのまま */
export function toggleWinner(winners: readonly Winner[], teamId: string): Winner[] {
  if (winners.some((w) => w.teamId === teamId)) return winners.filter((w) => w.teamId !== teamId)
  if (winners.length >= MAX_WINNERS) return winners.slice()
  return [...winners, { teamId, label: '' }]
}

/** 発表順を delta だけ移動する（範囲外なら変更なし） */
export function moveWinner(winners: readonly Winner[], teamId: string, delta: number): Winner[] {
  const from = winners.findIndex((w) => w.teamId === teamId)
  const to = from + delta
  if (from < 0 || to < 0 || to >= winners.length) return winners.slice()
  const next = winners.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export function setWinnerLabel(winners: readonly Winner[], teamId: string, label: string): Winner[] {
  return winners.map((w) => (w.teamId === teamId ? { ...w, label: label.slice(0, MAX_LABEL_LENGTH) } : w))
}

/** 登録チームと突き合わせて発表順のリストにする（削除済みのチームは除く） */
export function resolveLineup(teams: readonly Team[], winners: readonly Winner[]): LineupEntry[] {
  const byId = new Map(teams.map((t) => [t.id, t]))
  const out: LineupEntry[] = []
  for (const w of winners) {
    const team = byId.get(w.teamId)
    if (team) out.push({ team, label: w.label.trim() })
  }
  return out
}
