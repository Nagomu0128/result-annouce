import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ThemeName } from '../lib/brand'
import {
  loadData,
  MAX_TEAMS,
  newId,
  parseData,
  saveData,
  STORAGE_KEY,
  type AppData,
} from '../lib/storage'
import { moveWinner, setWinnerLabel, toggleWinner } from '../lib/winners'

export type AddResult = { added: number; duplicates: number; overflow: number }

type AppState = {
  data: AppData
  setEventTitle: (v: string) => void
  setChapterName: (v: string) => void
  setTheme: (v: ThemeName) => void
  addTeams: (names: string[]) => AddResult
  removeTeam: (id: string) => void
  clearTeams: () => void
  /** 発表チームに加える / 外す（最大 MAX_WINNERS） */
  toggleWinner: (teamId: string) => void
  /** 発表順を delta だけ動かす（-1 で1つ前へ） */
  moveWinner: (teamId: string, delta: number) => void
  setWinnerLabel: (teamId: string, label: string) => void
  setIntervalSec: (sec: number) => void
}

const Ctx = createContext<AppState | null>(null)

const normalize = (s: string) => s.trim().replace(/\s+/g, ' ')
const keyOf = (s: string) => normalize(s).toLowerCase()

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData)

  useEffect(() => saveData(data), [data])

  // 別タブ（例: 設定はPC、発表はプロジェクター用ウィンドウ）と同期する
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setData(parseData(e.newValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const addTeams = useCallback(
    (names: string[]): AddResult => {
      const existing = new Set(data.teams.map((t) => keyOf(t.name)))
      const toAdd: string[] = []
      let duplicates = 0
      let overflow = 0
      for (const raw of names) {
        const name = normalize(raw)
        if (!name) continue
        if (existing.has(keyOf(name))) {
          duplicates++
          continue
        }
        if (data.teams.length + toAdd.length >= MAX_TEAMS) {
          overflow++
          continue
        }
        existing.add(keyOf(name))
        toAdd.push(name)
      }
      if (toAdd.length) {
        setData((d) => ({
          ...d,
          teams: [...d.teams, ...toAdd.map((name) => ({ id: newId(), name }))].slice(0, MAX_TEAMS),
        }))
      }
      return { added: toAdd.length, duplicates, overflow }
    },
    [data.teams],
  )

  const value = useMemo<AppState>(
    () => ({
      data,
      setEventTitle: (v) => setData((d) => ({ ...d, eventTitle: v })),
      setChapterName: (v) => setData((d) => ({ ...d, chapterName: v })),
      setTheme: (v) => setData((d) => ({ ...d, theme: v })),
      addTeams,
      removeTeam: (id) =>
        setData((d) => ({
          ...d,
          teams: d.teams.filter((t) => t.id !== id),
          winners: d.winners.filter((w) => w.teamId !== id),
        })),
      clearTeams: () => setData((d) => ({ ...d, teams: [], winners: [] })),
      toggleWinner: (teamId) => setData((d) => ({ ...d, winners: toggleWinner(d.winners, teamId) })),
      moveWinner: (teamId, delta) => setData((d) => ({ ...d, winners: moveWinner(d.winners, teamId, delta) })),
      setWinnerLabel: (teamId, label) =>
        setData((d) => ({ ...d, winners: setWinnerLabel(d.winners, teamId, label) })),
      setIntervalSec: (sec) => setData((d) => ({ ...d, intervalSec: sec })),
    }),
    [data, addTeams],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppState(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAppState must be used inside AppStateProvider')
  return v
}
