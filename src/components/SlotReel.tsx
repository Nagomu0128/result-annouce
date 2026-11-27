import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { spinProgress, spinVelocity, textUnits, type Reel } from '../lib/reel'
import { Arrow } from './brand/Shapes'

type Props = {
  reel: Reel
  colorOf: (teamId: string) => string
  spinning: boolean
  landed: boolean
  durationMs: number
  /** 中央の行が切り替わるたびに呼ばれる（speed = 行/秒） */
  onRowPass?: (speed: number) => void
  onLanded: () => void
}

const FILTER_ID = 'reel-motion-blur'

export function SlotReel({ reel, colorOf, spinning, landed, durationMs, onRowPass, onLanded }: Props) {
  const stripRef = useRef<HTMLDivElement>(null)
  const blurRef = useRef<SVGFEGaussianBlurElement>(null)
  const onRowPassRef = useRef(onRowPass)
  const onLandedRef = useRef(onLanded)
  useEffect(() => {
    onRowPassRef.current = onRowPass
    onLandedRef.current = onLanded
  })

  const setPos = (pos: number) => stripRef.current?.style.setProperty('--pos', String(pos))

  // 静止時の位置。回転開始時も描画前に開始位置へ合わせる
  // （連続発表で前回の停止位置のまま新しいリールが一瞬見えないように）
  useLayoutEffect(() => {
    setPos(landed && !spinning ? reel.targetIndex : reel.startIndex)
  }, [reel, spinning, landed])

  // 回転アニメーション（React の再レンダーを挟まず rAF で直接動かす）
  useEffect(() => {
    if (!spinning) return
    const { startIndex, targetIndex } = reel
    const distance = targetIndex - startIndex
    let raf = 0
    let t0 = -1
    let lastRow = startIndex

    const frame = (now: number) => {
      if (t0 < 0) t0 = now
      const t = Math.min(1, (now - t0) / durationMs)
      const pos = startIndex + distance * spinProgress(t)
      setPos(pos)

      const speed = (spinVelocity(t) * distance) / (durationMs / 1000)
      blurRef.current?.setAttribute('stdDeviation', `0 ${Math.min(7, speed * 0.16).toFixed(2)}`)

      const row = Math.round(pos)
      if (row !== lastRow) {
        lastRow = row
        onRowPassRef.current?.(speed)
      }

      if (t < 1) {
        raf = requestAnimationFrame(frame)
      } else {
        blurRef.current?.setAttribute('stdDeviation', '0 0')
        onLandedRef.current()
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [spinning, reel, durationMs])

  return (
    <div className={`reel ${spinning ? 'is-spinning' : ''} ${landed ? 'is-landed' : ''}`}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <filter id={FILTER_ID} x="0" y="-20%" width="100%" height="140%">
          <feGaussianBlur ref={blurRef} stdDeviation="0 0" />
        </filter>
      </svg>

      <div className="reel-pointer reel-pointer--left">
        <Arrow direction="right" />
      </div>

      <div className="reel-center">
        <div className="reel-highlight" />
        <div className="reel-mask">
          <div className="reel-window" style={spinning ? { filter: `url(#${FILTER_ID})` } : undefined}>
            <div className="reel-strip" ref={stripRef} aria-hidden="true">
              {reel.items.map((it, i) => (
                <div
                  key={it.key}
                  className={`reel-row ${landed && i === reel.targetIndex ? 'is-winner' : ''}`}
                  style={{ '--units': textUnits(it.team.name) + 1.4 } as CSSProperties}
                >
                  <span className="reel-dot" style={{ background: colorOf(it.team.id) }} />
                  <span className="reel-name">{it.team.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="reel-pointer reel-pointer--right">
        <Arrow direction="left" />
      </div>
    </div>
  )
}
