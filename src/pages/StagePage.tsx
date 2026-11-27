import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import { Link } from 'react-router-dom'
import { BrandLockup } from '../components/brand/GdgLogo'
import { Asterisk, DoubleSlash, Dots, Globe, People } from '../components/brand/Shapes'
import { Countdown } from '../components/Countdown'
import {
  ArrowRightIcon,
  FullscreenIcon,
  PauseIcon,
  PlayIcon,
  SettingsIcon,
  SoundOffIcon,
  SoundOnIcon,
} from '../components/Icons'
import { NotchFrame } from '../components/NotchFrame'
import { ResultsBoard } from '../components/ResultsBoard'
import { SlotReel } from '../components/SlotReel'
import { useAppState } from '../hooks/useAppState'
import { CORE, teamColor, themeVars } from '../lib/brand'
import { celebrate } from '../lib/celebrate'
import { buildReel, visibleAtTarget, type Reel } from '../lib/reel'
import {
  ensureAudio,
  isMuted,
  playFinale,
  playTick,
  setMuted,
  startDrumroll,
  type Drumroll,
} from '../lib/sound'
import type { Team } from '../lib/storage'
import { resolveLineup, type LineupEntry } from '../lib/winners'
import '../styles/stage.css'

/**
 * idle → spinning → landed →（次のチームがあれば）spinning → landed → … → results
 * 発表チームが1つだけのときは landed で終わる（従来どおり）。
 */
type Phase = 'idle' | 'spinning' | 'landed' | 'results'

/** START を押した時点の内容。発表の途中で設定画面が編集されても影響しないように固定する */
type Run = { teams: Team[]; lineup: LineupEntry[] }

const MIN_SPIN_MS = 5000
const MAX_SPIN_MS = 7000
const START_KEYS = new Set([' ', 'Enter', 'ArrowRight', 'PageDown'])
const CONGRATS = 'Congratulations!'
const CONGRATS_COLORS = [CORE.blue, CORE.red, CORE.yellow, CORE.green]

function toggleFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen()
  else void document.documentElement.requestFullscreen?.().catch(() => {})
}

function LongArrow() {
  return (
    <div className="long-arrow" aria-hidden="true">
      <svg viewBox="0 0 24 28">
        <path d="M22 2 Q17 13 2 14 Q17 15 22 26" />
      </svg>
    </div>
  )
}

/** カード右上の進行状況（何チーム目か） */
function Rounds({ total, current, done }: { total: number; current: number | null; done: number }) {
  return (
    <ol className="rounds" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <li key={i} className={`round ${i < done ? 'is-done' : ''} ${i === current ? 'is-current' : ''}`}>
          {i + 1}
        </li>
      ))}
    </ol>
  )
}

function Congrats() {
  return (
    <p className="congrats" aria-hidden="true">
      {[...CONGRATS].map((ch, i) => (
        <span
          key={i}
          style={{ color: CONGRATS_COLORS[i % CONGRATS_COLORS.length], animationDelay: `${i * 35}ms` }}
        >
          {ch}
        </span>
      ))}
    </p>
  )
}

const withLabel = (e: LineupEntry) => (e.label ? `${e.label} ${e.team.name}` : e.team.name)

export function StagePage() {
  const { data } = useAppState()
  const { teams, winners, intervalSec } = data
  const liveLineup = useMemo(() => resolveLineup(teams, winners), [teams, winners])

  const [phase, setPhase] = useState<Phase>('idle')
  const phaseRef = useRef<Phase>('idle')
  const [round, setRound] = useState(0)
  const [run, setRun] = useState<Run | null>(null)
  const [step, setStep] = useState(0)
  const [reel, setReel] = useState<Reel | null>(null)
  const [durationMs, setDurationMs] = useState(6000)
  const [paused, setPaused] = useState(false)
  const [muted, setMutedState] = useState(isMuted)
  const rollRef = useRef<Drumroll | null>(null)
  const stopConfettiRef = useRef<((clearScreen?: boolean) => void) | null>(null)

  const go = (p: Phase) => {
    phaseRef.current = p
    setPhase(p)
  }

  // 発表中は START 時点の内容、待機中は最新の設定を表示する
  const lineup = run?.lineup ?? liveLineup
  const total = lineup.length
  const multi = total > 1
  const current = lineup[step] ?? null
  const isLast = step >= total - 1
  const autoAdvance = intervalSec > 0

  useEffect(() => {
    document.title = `${data.eventTitle || '結果発表'} | 結果発表スロット`
  }, [data.eventTitle])

  // 待機中のみ1チーム目のリールを作り直す（回転中に設定が変わっても影響しない）。
  // チームの構成が変わったときだけ作り直し、設定画面でタイトル等を編集しても
  // プロジェクターに映っている待機画面の並びが変わらないようにする。
  const teamsKey = useMemo(() => teams.map((t) => `${t.id}\u0001${t.name}`).join('\u0002'), [teams])
  const firstId = liveLineup[0]?.team.id ?? null
  useLayoutEffect(() => {
    if (phase !== 'idle') return
    setReel(firstId ? buildReel(teams, firstId) : null)
    // teams は teamsKey が変わったときに読めば十分
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, teamsKey, firstId, round])

  const colorTeams = run?.teams ?? teams
  const colorMap = useMemo(() => new Map(colorTeams.map((t, i) => [t.id, teamColor(i)])), [colorTeams])
  const colorOf = useCallback((id: string) => colorMap.get(id) ?? CORE.blue, [colorMap])

  const spin = useCallback((next: Reel) => {
    ensureAudio()
    const ms = MIN_SPIN_MS + Math.random() * (MAX_SPIN_MS - MIN_SPIN_MS)
    setDurationMs(ms)
    setReel(next)
    rollRef.current?.stop()
    rollRef.current = startDrumroll(ms / 1000)
    go('spinning')
  }, [])

  const start = useCallback(() => {
    if (phaseRef.current !== 'idle' || !reel || liveLineup.length === 0) return
    setRun({ teams, lineup: liveLineup })
    setStep(0)
    setPaused(false)
    spin(reel)
  }, [reel, teams, liveLineup, spin])

  const handleLanded = useCallback(() => {
    rollRef.current?.stop()
    rollRef.current = null
    playFinale()
    stopConfettiRef.current?.()
    stopConfettiRef.current = celebrate()
    setPaused(false)
    go('landed')
  }, [])

  /** 次のチームの発表へ。最後のチームの後は受賞チーム一覧を表示する */
  const advance = useCallback(() => {
    if (phaseRef.current !== 'landed' || !run || !reel || run.lineup.length < 2) return
    // 次の発射は止めるが、舞っている紙吹雪はそのまま落とす
    stopConfettiRef.current?.(false)
    stopConfettiRef.current = null
    const next = step + 1
    if (next < run.lineup.length) {
      // 発表済みのチームは次のリールに流さない
      const announced = new Set(run.lineup.slice(0, next).map((e) => e.team.id))
      const pool = run.teams.filter((t) => !announced.has(t.id))
      setStep(next)
      // 今止まっている画面から途切れずに回り始める
      spin(buildReel(pool, run.lineup[next].team.id, { from: visibleAtTarget(reel) }))
    } else {
      playFinale()
      stopConfettiRef.current = celebrate()
      go('results')
    }
  }, [run, reel, step, spin])

  const reset = useCallback(() => {
    stopConfettiRef.current?.()
    stopConfettiRef.current = null
    rollRef.current?.stop()
    rollRef.current = null
    setRun(null)
    setStep(0)
    setPaused(false)
    go('idle')
    setRound((r) => r + 1)
  }, [])

  const handleRowPass = useCallback((speed: number) => {
    // 減速してきたら 1 行ごとに「カチッ」
    if (speed < 18) playTick(Math.min(1, 1.3 - speed / 18))
  }, [])

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    setMutedState(next)
  }

  const canReset = (phase === 'landed' && !multi) || phase === 'results'

  // キーボード / プレゼンター用リモコン操作
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      const p = phaseRef.current
      if (START_KEYS.has(e.key)) {
        if (p === 'idle') {
          e.preventDefault()
          start()
        } else if (p === 'landed' && multi) {
          e.preventDefault()
          advance()
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (canReset) reset()
      } else if (e.key === 'p' || e.key === 'P') {
        if (p === 'landed' && multi && autoAdvance) setPaused((v) => !v)
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen()
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // ページを離れたら音と紙吹雪を止める
  useEffect(
    () => () => {
      rollRef.current?.stop()
      stopConfettiRef.current?.()
    },
    [],
  )

  const tabBadge = phase === 'results' ? '受賞チーム' : current?.label || null
  const doneCount = phase === 'results' ? total : phase === 'landed' ? step + 1 : step

  let announcement = ''
  if (phase === 'landed' && current) {
    announcement = multi ? `${step + 1}チーム目: ${withLabel(current)}` : `発表: ${withLabel(current)}`
  } else if (phase === 'results') {
    announcement = `受賞チーム: ${lineup.map(withLabel).join('、')}`
  }

  return (
    <div className={`stage stage--${phase}`} style={themeVars(data.theme) as CSSProperties}>
      <header className="stage-header">
        <BrandLockup chapterName={data.chapterName} className="stage-lockup" />
        <nav className="stage-controls" aria-label="発表画面の操作">
          <button
            className="icon-btn"
            type="button"
            onClick={toggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'サウンドをオンにする' : 'サウンドをオフにする'}
            title={muted ? 'サウンドをオン (M)' : 'サウンドをオフ (M)'}
          >
            {muted ? <SoundOffIcon /> : <SoundOnIcon />}
          </button>
          <button
            className="icon-btn"
            type="button"
            onClick={toggleFullscreen}
            aria-label="全画面表示"
            title="全画面表示 (F)"
          >
            <FullscreenIcon />
          </button>
          <Link className="icon-btn" to="/" aria-label="設定に戻る" title="設定に戻る">
            <SettingsIcon />
          </Link>
        </nav>
      </header>

      <main className="stage-main">
        <div className="stage-deco stage-deco--left" aria-hidden="true">
          <Dots className="deco-dots" fill="var(--theme-halftone)" />
          <DoubleSlash className="deco-slash" fill="var(--theme-core)" />
          <People className="deco-people" fill="var(--theme-halftone)" />
        </div>

        <NotchFrame
          className="stage-card"
          tab={
            <span className="stage-tab">
              {data.eventTitle || '結果発表'}
              {tabBadge ? (
                <span key={tabBadge} className="stage-tab-badge">
                  {tabBadge}
                </span>
              ) : null}
            </span>
          }
          aside={
            <div className="stage-aside">
              <LongArrow />
              {multi ? (
                <Rounds total={total} current={phase === 'results' ? null : step} done={doneCount} />
              ) : null}
            </div>
          }
          radius={36}
          tabRadius={24}
          fillet={24}
          stroke={3}
        >
          <div className="stage-card-body">
            {phase === 'results' && run ? (
              <ResultsBoard entries={run.lineup} colorOf={colorOf} />
            ) : reel ? (
              <SlotReel
                reel={reel}
                colorOf={colorOf}
                spinning={phase === 'spinning'}
                landed={phase === 'landed'}
                durationMs={durationMs}
                onRowPass={handleRowPass}
                onLanded={handleLanded}
              />
            ) : (
              <div className="stage-empty">
                <p>
                  {teams.length === 0
                    ? 'チームがまだ登録されていません。'
                    : '発表するチームが選択されていません。'}
                </p>
                <Link to="/" className="btn btn-primary">
                  設定画面へ
                </Link>
              </div>
            )}
          </div>
        </NotchFrame>

        <div className="stage-deco stage-deco--right" aria-hidden="true">
          <Globe className="deco-globe" />
          <Asterisk className="deco-asterisk" />
          <Dots className="deco-dots deco-dots--alt" fill="var(--theme-core)" />
        </div>
      </main>

      <footer className="stage-footer">
        {phase === 'idle' ? (
          <button className="start-btn" type="button" onClick={start} disabled={!reel}>
            START
          </button>
        ) : null}

        {phase === 'spinning' ? (
          <p className="stage-wait mono">
            Drum roll
            <span className="wait-dots" aria-hidden="true">
              <i>.</i>
              <i>.</i>
              <i>.</i>
            </span>
          </p>
        ) : null}

        {phase === 'landed' ? (
          <div className="congrats-wrap">
            <Congrats />
            {multi ? (
              <div className="next-controls">
                <button
                  className="btn btn-secondary next-btn"
                  type="button"
                  onClick={advance}
                  title={`${isLast ? '結果一覧へ' : '次の発表へ'} (Space / →)`}
                >
                  {isLast ? '結果一覧へ' : '次の発表へ'}
                  {autoAdvance && !paused ? (
                    <Countdown key={step} seconds={intervalSec} onDone={advance} />
                  ) : (
                    <ArrowRightIcon />
                  )}
                </button>
                {autoAdvance ? (
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => setPaused((v) => !v)}
                    aria-pressed={paused}
                    aria-label={paused ? '自動で進める' : '自動で進むのを一時停止'}
                    title={paused ? '自動で進める (P)' : '一時停止 (P)'}
                  >
                    {paused ? <PlayIcon /> : <PauseIcon />}
                  </button>
                ) : null}
              </div>
            ) : (
              <button className="btn btn-secondary again-btn" type="button" onClick={reset} title="もう一度 (R)">
                もう一度
              </button>
            )}
          </div>
        ) : null}

        {phase === 'results' ? (
          <div className="congrats-wrap">
            <Congrats />
            <button className="btn btn-secondary again-btn" type="button" onClick={reset} title="最初から (R)">
              最初からもう一度
            </button>
          </div>
        ) : null}

        <p className="sr-only" aria-live="assertive">
          {announcement}
        </p>
      </footer>

      <div className="stage-flash" aria-hidden="true" />
    </div>
  )
}
