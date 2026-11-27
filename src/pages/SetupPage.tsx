import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { BrandLockup } from '../components/brand/GdgLogo'
import { Asterisk, DoubleSlash, Dots, Globe, People } from '../components/brand/Shapes'
import { ArrowRightIcon, ChevronDownIcon, ChevronUpIcon, CloseIcon } from '../components/Icons'
import { NotchFrame } from '../components/NotchFrame'
import { useAppState, type AddResult } from '../hooks/useAppState'
import { CORE, teamColor, THEME_LABEL, THEME_NAMES, themeVars } from '../lib/brand'
import { INTERVAL_OPTIONS, MAX_LABEL_LENGTH, MAX_TEAMS, MAX_WINNERS } from '../lib/storage'
import { resolveLineup } from '../lib/winners'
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

const intervalLabel = (sec: number) => (sec === 0 ? '手動' : `${sec}秒`)

export function SetupPage() {
  const {
    data,
    setEventTitle,
    setChapterName,
    setTheme,
    addTeams,
    removeTeam,
    clearTeams,
    toggleWinner,
    moveWinner,
    setWinnerLabel,
    setIntervalSec,
  } = useAppState()
  const [single, setSingle] = useState('')
  const [bulk, setBulk] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    document.title = '設定 | 結果発表スロット'
  }, [])

  const count = data.teams.length
  const full = count >= MAX_TEAMS
  const lineup = useMemo(() => resolveLineup(data.teams, data.winners), [data.teams, data.winners])
  const orderOf = useMemo(() => new Map(lineup.map((e, i) => [e.team.id, i])), [lineup])
  const colorOf = useMemo(() => new Map(data.teams.map((t, i) => [t.id, teamColor(i)])), [data.teams])
  const picksFull = lineup.length >= MAX_WINNERS
  const ready = lineup.length > 0
  const intervalOptions: number[] = INTERVAL_OPTIONS.includes(data.intervalSec as (typeof INTERVAL_OPTIONS)[number])
    ? [...INTERVAL_OPTIONS]
    : [...INTERVAL_OPTIONS, data.intervalSec].sort((a, b) => a - b)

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
            チームを登録して、発表するチームを最大{MAX_WINNERS}つ選んでください。
            <br />
            発表画面で START を押すとスロットが回り、選んだ順に1チームずつ発表します。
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
                <p className="hint">
                  □ を押して発表するチームを最大{MAX_WINNERS}つ選んでください。選んだ順に発表します（順番は 04
                  で変更できます）。発表画面には表示されません。
                </p>
                <ul className="team-list" aria-label="発表するチーム">
                  {data.teams.map((t, i) => {
                    const order = orderOf.get(t.id)
                    const selected = order !== undefined
                    const locked = !selected && picksFull
                    return (
                      <li
                        key={t.id}
                        className={`team-row ${selected ? 'is-selected' : ''} ${locked ? 'is-locked' : ''}`}
                      >
                        <label className="team-pick" title={locked ? `発表できるのは${MAX_WINNERS}チームまでです` : undefined}>
                          <input
                            type="checkbox"
                            checked={selected}
                            disabled={locked}
                            onChange={() => toggleWinner(t.id)}
                          />
                          <span className="check mono" aria-hidden="true">
                            {selected ? order + 1 : null}
                          </span>
                          <span className="team-num mono">{String(i + 1).padStart(2, '0')}</span>
                          <span className="team-dot" style={{ background: teamColor(i) }} aria-hidden="true" />
                          <span className="team-name" title={t.name}>
                            {t.name}
                          </span>
                          {selected ? (
                            <span className="team-badge mono">
                              {lineup[order].label ? lineup[order].label : `#${order + 1}`}
                            </span>
                          ) : null}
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

        <NotchFrame
          className="panel panel--lineup"
          tab={
            <span className="tab-label">
              <span className="mono tab-num">04</span>発表順
            </span>
          }
        >
          <div className="panel-body lineup-layout">
            <div className="lineup-main">
              <div className="lineup-head">
                <span className="mono counter-text">
                  <b>{lineup.length}</b> / {MAX_WINNERS}
                </span>
                <span className="hint">上から順に発表します。賞の名前は発表画面と結果一覧に表示されます。</span>
              </div>
              {lineup.length === 0 ? (
                <div className="empty empty--sm">
                  <p>03 のチーム一覧で発表するチームを選んでください</p>
                </div>
              ) : (
                <ol className="lineup-list" aria-label="発表順">
                  {lineup.map((e, i) => (
                    <li key={e.team.id} className="lineup-row">
                      <span className="lineup-num mono" aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className="lineup-team">
                        <span
                          className="team-dot"
                          style={{ background: colorOf.get(e.team.id) ?? CORE.blue }}
                          aria-hidden="true"
                        />
                        <span className="team-name" title={e.team.name}>
                          {e.team.name}
                        </span>
                      </span>
                      <input
                        className="input input--sm lineup-label"
                        aria-label={`${e.team.name} の賞の名前`}
                        value={data.winners.find((w) => w.teamId === e.team.id)?.label ?? ''}
                        maxLength={MAX_LABEL_LENGTH}
                        placeholder="賞の名前（任意）"
                        onChange={(ev) => setWinnerLabel(e.team.id, ev.target.value)}
                      />
                      <span className="lineup-actions">
                        <button
                          className="icon-btn icon-btn--sm icon-btn--plain"
                          type="button"
                          aria-label={`${e.team.name} を1つ前に`}
                          title="1つ前に"
                          disabled={i === 0}
                          onClick={() => moveWinner(e.team.id, -1)}
                        >
                          <ChevronUpIcon />
                        </button>
                        <button
                          className="icon-btn icon-btn--sm icon-btn--plain"
                          type="button"
                          aria-label={`${e.team.name} を1つ後に`}
                          title="1つ後に"
                          disabled={i === lineup.length - 1}
                          onClick={() => moveWinner(e.team.id, 1)}
                        >
                          <ChevronDownIcon />
                        </button>
                        <button
                          className="icon-btn icon-btn--sm"
                          type="button"
                          aria-label={`${e.team.name} を発表チームから外す`}
                          title="発表チームから外す"
                          onClick={() => toggleWinner(e.team.id)}
                        >
                          <CloseIcon />
                        </button>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <fieldset className="field lineup-interval">
              <legend className="field-label">次の発表までの間隔</legend>
              <div className="swatches">
                {intervalOptions.map((sec) => (
                  <label key={sec} className="swatch swatch--text">
                    <input
                      type="radio"
                      name="interval"
                      checked={data.intervalSec === sec}
                      onChange={() => setIntervalSec(sec)}
                    />
                    <span className="swatch-label">{intervalLabel(sec)}</span>
                  </label>
                ))}
              </div>
              <p className="hint">
                1チーム発表してから、次のドラムロールが始まるまでの時間です。「手動」のときや待ち時間の途中でも、発表画面で
                Space / → キーかボタンを押すと次へ進みます。全チームの発表が終わると受賞チームの一覧を表示します。
              </p>
            </fieldset>
          </div>
        </NotchFrame>
      </div>

      <footer className="setup-footer">
        <div className="setup-footer-inner">
          <p className="setup-status">
            {ready ? (
              <>
                <span className="mono setup-status-label">発表 {lineup.length}チーム</span>
                <b title={lineup.map((e) => e.team.name).join(' / ')}>
                  {lineup.map((e) => e.team.name).join(' / ')}
                </b>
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
