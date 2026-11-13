const INK = '#1e1e1e'

type PillProps = { x1: number; y1: number; x2: number; y2: number; fill: string }

function Pill({ x1, y1, x2, y2, fill }: PillProps) {
  return (
    <g strokeLinecap="round">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={24} />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={fill} strokeWidth={19} />
    </g>
  )
}

/** GDG の「< >」ロゴマーク */
export function GdgLogo({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 112 72"
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <Pill x1={16} y1={36} x2={37.5} y2={18} fill="#ea4335" />
      <Pill x1={16} y1={36} x2={37.5} y2={54} fill="#4285f4" />
      <Pill x1={96} y1={36} x2={74.5} y2={54} fill="#f9ab00" />
      <Pill x1={96} y1={36} x2={74.5} y2={18} fill="#34a853" />
    </svg>
  )
}

export function BrandLockup({ chapterName, className }: { chapterName?: string; className?: string }) {
  return (
    <div className={`lockup ${className ?? ''}`}>
      <GdgLogo className="lockup-logo" />
      <div className="lockup-text">
        <span className="lockup-name">Google Developer Group</span>
        {chapterName ? <span className="lockup-chapter">{chapterName}</span> : null}
      </div>
    </div>
  )
}
