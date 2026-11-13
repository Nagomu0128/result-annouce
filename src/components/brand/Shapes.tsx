// ブランドガイドのラインアイコン群（黒の細いアウトライン＋塗り）
type ShapeProps = { className?: string; fill?: string }

const common = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function Globe({ className }: ShapeProps) {
  return (
    <svg className={`deco ${className ?? ''}`} viewBox="0 0 100 100" aria-hidden="true" {...common}>
      <circle cx="50" cy="50" r="46" />
      <ellipse className="globe-meridian" cx="50" cy="50" rx="20" ry="46" />
      <line x1="6.9" y1="34" x2="93.1" y2="34" />
      <line x1="6.9" y1="66" x2="93.1" y2="66" />
    </svg>
  )
}

export function DoubleSlash({ className, fill = 'currentColor' }: ShapeProps) {
  return (
    <svg className={`deco ${className ?? ''}`} viewBox="-2 -2 92 104" aria-hidden="true" {...common}>
      <polygon points="28,0 50,0 22,100 0,100" style={{ fill }} stroke="#1e1e1e" />
      <polygon points="66,0 88,0 60,100 38,100" style={{ fill }} stroke="#1e1e1e" />
    </svg>
  )
}

export function Dots({ className, fill = 'currentColor' }: ShapeProps) {
  return (
    <svg className={`deco ${className ?? ''}`} viewBox="-2 -2 112 40" aria-hidden="true" {...common}>
      <circle className="dot dot-1" cx="18" cy="18" r="16" style={{ fill }} stroke="#1e1e1e" />
      <circle className="dot dot-2" cx="54" cy="18" r="16" style={{ fill }} stroke="#1e1e1e" />
      <circle className="dot dot-3" cx="90" cy="18" r="16" style={{ fill }} stroke="#1e1e1e" />
    </svg>
  )
}

export function People({ className, fill = 'none' }: ShapeProps) {
  return (
    <svg className={`deco ${className ?? ''}`} viewBox="-2 -2 112 70" aria-hidden="true" {...common}>
      <circle cx="20" cy="15" r="13" style={{ fill }} stroke="#1e1e1e" />
      <circle cx="54" cy="15" r="13" style={{ fill }} stroke="#1e1e1e" />
      <circle cx="88" cy="15" r="13" style={{ fill }} stroke="#1e1e1e" />
      <path d="M3 64 A17 24 0 0 1 37 64 A17 24 0 0 1 71 64 A17 24 0 0 1 105 64" />
    </svg>
  )
}

export function Asterisk({ className }: ShapeProps) {
  return (
    <svg className={`deco ${className ?? ''}`} viewBox="0 0 100 100" aria-hidden="true" {...common}>
      <g className="asterisk-rays">
        <line x1="50" y1="4" x2="50" y2="96" />
        <line x1="4" y1="50" x2="96" y2="50" />
        <line x1="17.5" y1="17.5" x2="82.5" y2="82.5" />
        <line x1="82.5" y1="17.5" x2="17.5" y2="82.5" />
      </g>
    </svg>
  )
}

/** ブランドの細い矢印（先端がカーブして開く） */
export function Arrow({ className, direction = 'right' }: { className?: string; direction?: 'left' | 'right' }) {
  return (
    <svg
      className={`deco ${className ?? ''}`}
      viewBox="0 0 200 40"
      preserveAspectRatio="xMaxYMid meet"
      aria-hidden="true"
      style={direction === 'left' ? { transform: 'scaleX(-1)' } : undefined}
      {...common}
    >
      <line x1="2" y1="20" x2="196" y2="20" />
      <path d="M170 3 Q176 18 197 20 Q176 22 170 37" />
    </svg>
  )
}
