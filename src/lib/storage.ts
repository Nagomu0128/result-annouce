import { THEME_NAMES, type ThemeName } from './brand'

export type Team = { id: string; name: string }

export type AppData = {
  eventTitle: string
  chapterName: string
  theme: ThemeName
  teams: Team[]
  winnerId: string | null
}

export const MAX_TEAMS = 50
export const STORAGE_KEY = 'result-announce:v1'

export const DEFAULT_DATA: AppData = {
  eventTitle: '結果発表',
  chapterName: '',
  theme: 'blue',
  teams: [],
  winnerId: null,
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

/** 保存データを安全に復元する（壊れていても既定値で起動できるように） */
export function parseData(raw: string | null): AppData {
  if (!raw) return DEFAULT_DATA
  try {
    const v = JSON.parse(raw) as Partial<AppData>
    const teams = Array.isArray(v.teams) ? v.teams.filter(isTeam).slice(0, MAX_TEAMS) : []
    const winnerId =
      typeof v.winnerId === 'string' && teams.some((t) => t.id === v.winnerId) ? v.winnerId : null
    return {
      eventTitle: typeof v.eventTitle === 'string' ? v.eventTitle : DEFAULT_DATA.eventTitle,
      chapterName: typeof v.chapterName === 'string' ? v.chapterName : DEFAULT_DATA.chapterName,
      theme: THEME_NAMES.includes(v.theme as ThemeName) ? (v.theme as ThemeName) : DEFAULT_DATA.theme,
      teams,
      winnerId,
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
