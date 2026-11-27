import { THEME_NAMES, type ThemeName } from './brand'

export type Team = { id: string; name: string }

/** 発表するチーム。label は「最優秀賞」などの賞の名前（任意） */
export type Winner = { teamId: string; label: string }

export type AppData = {
  eventTitle: string
  chapterName: string
  theme: ThemeName
  teams: Team[]
  /** 発表するチーム（配列の順に発表する） */
  winners: Winner[]
  /** 1チーム発表してから次のドラムロールを始めるまでの秒数。0 は手動で進める */
  intervalSec: number
}

export const MAX_TEAMS = 50
export const MAX_WINNERS = 5
export const MAX_LABEL_LENGTH = 30
export const INTERVAL_OPTIONS = [0, 3, 5, 8, 12] as const
export const DEFAULT_INTERVAL_SEC = 5
const MAX_INTERVAL_SEC = 60
export const STORAGE_KEY = 'result-announce:v1'

export const DEFAULT_DATA: AppData = {
  eventTitle: '結果発表',
  chapterName: '',
  theme: 'blue',
  teams: [],
  winners: [],
  intervalSec: DEFAULT_INTERVAL_SEC,
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function isTeam(v: unknown): v is Team {
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof (v as Team).id === 'string' &&
    typeof (v as Team).name === 'string'
  )
}

/** 発表チームの一覧を整える（存在しないチーム・重複を除き、最大 MAX_WINNERS 件） */
function sanitizeWinners(raw: unknown, teams: readonly Team[]): Winner[] {
  if (!Array.isArray(raw)) return []
  const ids = new Set(teams.map((t) => t.id))
  const seen = new Set<string>()
  const out: Winner[] = []
  for (const w of raw) {
    if (typeof w !== 'object' || w === null) continue
    const { teamId, label } = w as Partial<Winner>
    if (typeof teamId !== 'string' || !ids.has(teamId) || seen.has(teamId)) continue
    seen.add(teamId)
    out.push({ teamId, label: typeof label === 'string' ? label.slice(0, MAX_LABEL_LENGTH) : '' })
    if (out.length >= MAX_WINNERS) break
  }
  return out
}

type StoredData = Partial<AppData> & {
  /** 旧バージョン（発表チーム1つ）の形式 */
  winnerId?: unknown
}

/** 保存データを安全に復元する（壊れていても既定値で起動できるように） */
export function parseData(raw: string | null): AppData {
  if (!raw) return DEFAULT_DATA
  try {
    const v = JSON.parse(raw) as StoredData
    const teams = Array.isArray(v.teams) ? v.teams.filter(isTeam).slice(0, MAX_TEAMS) : []
    const winners = Array.isArray(v.winners)
      ? sanitizeWinners(v.winners, teams)
      : sanitizeWinners(typeof v.winnerId === 'string' ? [{ teamId: v.winnerId, label: '' }] : [], teams)
    const interval = v.intervalSec
    return {
      eventTitle: typeof v.eventTitle === 'string' ? v.eventTitle : DEFAULT_DATA.eventTitle,
      chapterName: typeof v.chapterName === 'string' ? v.chapterName : DEFAULT_DATA.chapterName,
      theme: THEME_NAMES.includes(v.theme as ThemeName) ? (v.theme as ThemeName) : DEFAULT_DATA.theme,
      teams,
      winners,
      intervalSec:
        typeof interval === 'number' && Number.isInteger(interval) && interval >= 0 && interval <= MAX_INTERVAL_SEC
          ? interval
          : DEFAULT_INTERVAL_SEC,
    }
  } catch {
    return DEFAULT_DATA
  }
}

export function loadData(): AppData {
  try {
    return parseData(localStorage.getItem(STORAGE_KEY))
  } catch {
    return DEFAULT_DATA
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // プライベートモード等で保存できなくてもアプリは動かす
  }
}
