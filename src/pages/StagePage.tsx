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
import { FullscreenIcon, SettingsIcon, SoundOffIcon, SoundOnIcon } from '../components/Icons'
import { NotchFrame } from '../components/NotchFrame'
import { SlotReel } from '../components/SlotReel'
import { useAppState } from '../hooks/useAppState'
import { CORE, teamColor, themeVars } from '../lib/brand'
import { celebrate } from '../lib/celebrate'
import { buildReel, type Reel } from '../lib/reel'
import {
  ensureAudio,
  isMuted,
  playFinale,
  playTick,
  setMuted,
  startDrumroll,
  type Drumroll,
} from '../lib/sound'
import '../styles/stage.css'

type Phase = 'idle' | 'spinning' | 'landed'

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

export function StagePage() {
  const { data } = useAppState()
  const { teams, winnerId } = data
  const winner = teams.find((t) => t.id === winnerId) ?? null

  const [phase, setPhase] = useState<Phase>('idle')
  const phaseRef = useRef<Phase>('idle')
  const [round, setRound] = useState(0)
  const [reel, setReel] = useState<Reel | null>(null)
  const [durationMs, setDurationMs] = useState(6000)
  const [muted, setMutedState] = useState(isMuted)
  const rollRef = useRef<Drumroll | null>(null)
  const stopConfettiRef = useRef<(() => void) | null>(null)

  const go = (p: Phase) => {
    phaseRef.current = p
    setPhase(p)
  }

  useEffect(() => {
    document.title = `${data.eventTitle || '結果発表'} | 結果発表スロット`
  }, [data.eventTitle])

  // 待機中のみリールを作り直す（回転中に設定が変わっても影響しない）
  const hasWinner = winner !== null
  useLayoutEffect(() => {
    if (phase !== 'idle') return
    setReel(hasWinner && winnerId ? buildReel(teams, winnerId) : null)
  }, [phase, teams, winnerId, hasWinner, round])

  const colorMap = useMemo(() => new Map(teams.map((t, i) => [t.id, teamColor(i)])), [teams])
  const colorOf = useCallback((id: string) => colorMap.get(id) ?? CORE.blue, [colorMap])

  const start = useCallback(() => {
    if (phaseRef.current !== 'idle' || !reel) return
    ensureAudio()
    const ms = MIN_SPIN_MS + Math.random() * (MAX_SPIN_MS - MIN_SPIN_MS)
    setDurationMs(ms)
    rollRef.current?.stop()
    rollRef.current = startDrumroll(ms / 1000)
    go('spinning')
  }, [reel])

  const handleLanded = useCallback(() => {
    rollRef.current?.stop()
    rollRef.current = null
    playFinale()
    stopConfettiRef.current?.()
    stopConfettiRef.current = celebrate()
    go('landed')
  }, [])

  const reset = useCallback(() => {
    stopConfettiRef.current?.()
    stopConfettiRef.current = null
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

  // キーボード / プレゼンター用リモコン操作
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, select')) return
      if (phaseRef.current === 'idle' && START_KEYS.has(e.key)) {
        e.preventDefault()
        start()
      } else if (phaseRef.current === 'landed' && (e.key === 'r' || e.key === 'R')) {
        reset()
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
          tab={<span className="stage-tab">{data.eventTitle || '結果発表'}</span>}
          aside={<LongArrow />}
          radius={36}
          tabRadius={24}
          fillet={24}
          stroke={3}
        >
          <div className="stage-card-body">
            {reel ? (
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
            <button className="btn btn-secondary again-btn" type="button" onClick={reset} title="もう一度 (R)">
              もう一度
            </button>
          </div>
        ) : null}

        <p className="sr-only" aria-live="assertive">
          {phase === 'landed' && winner ? `発表: ${winner.name}` : ''}
        </p>
      </footer>

      <div className="stage-flash" aria-hidden="true" />
    </div>
  )
}
