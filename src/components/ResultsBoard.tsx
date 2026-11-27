import type { CSSProperties } from 'react'
import { textUnits } from '../lib/reel'
import type { LineupEntry } from '../lib/winners'

type Props = {
  entries: readonly LineupEntry[]
  colorOf: (teamId: string) => string
}

/** 全チームの発表が終わった後の受賞チーム一覧（発表順） */
export function ResultsBoard({ entries, colorOf }: Props) {
  // 一番長い行に合わせて全行の文字サイズをそろえる（番号・賞名・ドット・余白ぶんを足す）
  const units = Math.max(
    ...entries.map((e) => textUnits(e.team.name) + (e.label ? textUnits(e.label) * 0.62 + 1.4 : 0) + 3.6),
  )

  return (
    <ol className="results" aria-label="受賞チーム" style={{ '--units': units } as CSSProperties}>
      {entries.map((e, i) => (
        <li key={e.team.id} className="results-row" style={{ '--i': i } as CSSProperties}>
          <span className="results-num mono">{i + 1}</span>
          {e.label ? <span className="results-label">{e.label}</span> : null}
          <span className="results-dot" style={{ background: colorOf(e.team.id) }} aria-hidden="true" />
          <span className="results-name" title={e.team.name}>
            {e.team.name}
          </span>
        </li>
      ))}
    </ol>
  )
}
