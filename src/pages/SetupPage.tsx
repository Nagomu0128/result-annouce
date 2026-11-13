import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BrandLockup } from '../components/brand/GdgLogo'
import { Asterisk, DoubleSlash, Dots, Globe, People } from '../components/brand/Shapes'
import { ArrowRightIcon, CloseIcon } from '../components/Icons'
import { NotchFrame } from '../components/NotchFrame'
import { useAppState, type AddResult } from '../hooks/useAppState'
import { CORE, teamColor, THEME_LABEL, THEME_NAMES, themeVars } from '../lib/brand'
import { MAX_TEAMS } from '../lib/storage'
import '../styles/setup.css'

type Notice = { kind: 'ok' | 'warn'; text: string }

function describe(r: AddResult): Notice {
  const parts: string[] = []
  if (r.added) parts.push(`${r.added}チーム追加しました`)
  if (r.duplicates) parts.push(`重複${r.duplicates}件はスキップしました`)
  if (r.overflow) parts.push(`上限${MAX_TEAMS}チームのため${r.overflow}件は追加できませんでした`)
  if (!parts.length) parts.push('チーム名を入力してください')
  return { kind: r.added && !r.duplicates && !r.overflow ? 'ok' : 'warn', text: parts.join(' / ') }
}

export function SetupPage() {
  const { data, setEventTitle, setChapterName, setTheme, addTeams, removeTeam, clearTeams, setWinner } =
    useAppState()
  const [single, setSingle] = useState('')
  const [bulk, setBulk] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    document.title = '設定 | 結果発表スロット'
  }, [])

  const count = data.teams.length
  const full = count >= MAX_TEAMS
  const winner = data.teams.find((t) => t.id === data.winnerId) ?? null
  const ready = count > 0 && winner !== null

  const onAddSingle = (e: FormEvent) => {
    e.preventDefault()
    const r = addTeams([single])
    setNotice(describe(r))
    if (r.added) setSingle('')
  }

  const onAddBulk = (e: FormEvent) => {
    e.preventDefault()
    const r = addTeams(bulk.split(/\r?\n/))
    setNotice(describe(r))
    if (r.added) setBulk('')
  }

  const onClear = () => {
    if (window.confirm('登録したチームをすべて削除しますか？')) {
      clearTeams()
      setNotice(null)
    }
  }

  return (
    <div className="setup" style={themeVars(data.theme) as CSSProperties}>
      <header className="setup-header">
        <BrandLockup chapterName={data.chapterName} />
        <span className="setup-kicker mono">Setup</span>
      </header>

      <section className="setup-hero">
        <div>
          <h1 className="setup-title">
            <b>結果発表</b>スロット
          </h1>
          <p className="setup-lead">
            チームを登録して、発表するチームを1つ選んでください。
            <br />
            発表画面で START を押すとスロットが回り、選んだチームで止まります。
          </p>
        </div>
        <div className="setup-hero-deco" aria-hidden="true">
          <Dots className="hero-dots" fill="var(--theme-halftone)" />
          <DoubleSlash className="hero-slash" fill="var(--theme-core)" />
          <Globe className="hero-globe" />
          <Asterisk className="hero-asterisk" />
        </div>
      </section>

      <div className="setup-grid">
        <div className="setup-col">
          <NotchFrame
            className="panel"
            tab={
              <span className="tab-label">
                <span className="mono tab-num">01</span>イベント
              </span>
            }
          >
            <div className="panel-body">
              <label className="field">
                <span className="field-label">タイトル（発表画面のタブに表示）</span>
                <input
                  className="input"
                  value={data.eventTitle}
                  maxLength={40}
                  placeholder="結果発表"
                  onChange={(e) => setEventTitle(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">チャプター名（ロゴの下に表示・任意）</span>
                <input
                  className="input"
                  value={data.chapterName}
                  maxLength={60}
                  placeholder="例: ○○大学"
                  onChange={(e) => setChapterName(e.target.value)}
                />
              </label>
              <fieldset className="field">
                <legend className="field-label">テーマカラー</legend>
                <div className="swatches">
                  {THEME_NAMES.map((name) => (
                    <label key={name} className="swatch">
                      <input
                        type="radio"
                        name="theme"
                        checked={data.theme === name}
                        onChange={() => setTheme(name)}
                      />
                      <span className="swatch-chip" style={{ background: CORE[name] }} aria-hidden="true" />
                      <span className="swatch-label">{THEME_LABEL[name]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </NotchFrame>

          <NotchFrame
            className="panel"
            tab={
              <span className="tab-label">
                <span className="mono tab-num">02</span>チームを追加
              </span>
            }
          >
            <div className="panel-body">
              <form className="add-row" onSubmit={onAddSingle}>
                <input
                  className="input"
                  aria-label="チーム名"
                  value={single}
                  maxLength={60}
                  placeholder={full ? `上限の${MAX_TEAMS}チームに達しました` : 'チーム名を入力して Enter'}
                  disabled={full}
                  onChange={(e) => setSingle(e.target.value)}
                />
                <button className="btn btn-primary" type="submit" disabled={full || !single.trim()}>
                  追加
                </button>
              </form>

              <form className="bulk" onSubmit={onAddBulk}>
                <label className="field-label" htmlFor="bulk-input">
                  まとめて追加（1行に1チーム）
                </label>
                <textarea
                  id="bulk-input"
                  className="input textarea"
                  rows={5}
                  value={bulk}
                  placeholder={'チームA\nチームB\nチームC'}
                  disabled={full}
                  onChange={(e) => setBulk(e.target.value)}
                />
                <button className="btn btn-secondary" type="submit" disabled={full || !bulk.trim()}>
                  まとめて追加
                </button>
              </form>

              <p className={`notice ${notice ? `notice--${notice.kind}` : ''}`} role="status" aria-live="polite">
                {notice?.text}
              </p>
            </div>
          </NotchFrame>
        </div>

        <NotchFrame
          className="panel panel--teams"
          tab={
            <span className="tab-label">
              <span className="mono tab-num">03</span>チーム一覧
            </span>
          }
        >
          <div className="panel-body">
            <div className="teams-head">
              <div className="counter">
                <span className="mono counter-text">
                  <b>{count}</b> / {MAX_TEAMS}
                </span>
                <span className="meter" aria-hidden="true">
                  <span style={{ width: `${(count / MAX_TEAMS) * 100}%` }} />
                </span>
              </div>
              <button className="btn btn-ghost btn-sm" type="button" disabled={!count} onClick={onClear}>
                すべて削除
              </button>
            </div>

            {count === 0 ? (
              <div className="empty">
                <People className="empty-icon" fill="var(--theme-pastel)" />
                <p>まだチームが登録されていません</p>
              </div>
            ) : (
              <>
                <p className="hint">● を押して発表するチームを1つ選んでください（発表画面には表示されません）</p>
                <ul className="team-list" role="radiogroup" aria-label="発表するチーム">
                  {data.teams.map((t, i) => {
                    const selected = t.id === data.winnerId
                    return (
                      <li key={t.id} className={`team-row ${selected ? 'is-selected' : ''}`}>
                        <label className="team-pick">
                          <input
                            type="radio"
                            name="winner"
                            checked={selected}
                            onChange={() => setWinner(t.id)}
                          />
                          <span className="radio" aria-hidden="true" />
                          <span className="team-num mono">{String(i + 1).padStart(2, '0')}</span>
                          <span className="team-dot" style={{ background: teamColor(i) }} aria-hidden="true" />
                          <span className="team-name" title={t.name}>
                            {t.name}
                          </span>
                          {selected ? <span className="team-badge mono">WINNER</span> : null}
                        </label>
                        <button
                          className="icon-btn icon-btn--sm"
                          type="button"
                          aria-label={`${t.name} を削除`}
                          title="削除"
                          onClick={() => removeTeam(t.id)}
                        >
                          <CloseIcon />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>
        </NotchFrame>
      </div>

      <footer className="setup-footer">
        <div className="setup-footer-inner">
          <p className="setup-status">
            {ready ? (
              <>
                <span className="mono setup-status-label">WINNER</span>
                <b>{winner.name}</b>
              </>
            ) : count === 0 ? (
              'チームを登録してください'
            ) : (
              '発表するチームを選択してください'
            )}
          </p>
          {ready ? (
            <Link to="/stage" className="btn btn-primary btn-lg">
              発表画面へ <ArrowRightIcon />
            </Link>
          ) : (
            <button className="btn btn-primary btn-lg" type="button" disabled>
              発表画面へ <ArrowRightIcon />
            </button>
          )}
        </div>
      </footer>
    </div>
  )
}
