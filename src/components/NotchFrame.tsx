import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

type Box = { w: number; h: number; tw: number; th: number }

type Props = {
  /** 左上のタブに表示する内容 */
  tab: ReactNode
  /** タブの右側（カードの上）に置く装飾 */
  aside?: ReactNode
  children: ReactNode
  className?: string
  radius?: number
  tabRadius?: number
  fillet?: number
  stroke?: number
}

/**
 * ブランドガイドのテンプレートにある「タブ付き角丸カード」。
 * 実寸を測って SVG パスで描くので、角丸と線幅がどのサイズでも崩れない。
 */
export function NotchFrame({
  tab,
  aside,
  children,
  className,
  radius = 28,
  tabRadius = 18,
  fillet = 18,
  stroke = 2,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const tabRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<Box>({ w: 0, h: 0, tw: 0, th: 0 })

  useLayoutEffect(() => {
    const root = rootRef.current
    const tabEl = tabRef.current
    if (!root || !tabEl) return
    const measure = () => {
      const next = { w: root.offsetWidth, h: root.offsetHeight, tw: tabEl.offsetWidth, th: tabEl.offsetHeight }
      setBox((b) => (b.w === next.w && b.h === next.h && b.tw === next.tw && b.th === next.th ? b : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    ro.observe(tabEl)
    return () => ro.disconnect()
  }, [])

  const d = framePath(box, radius, tabRadius, fillet, stroke / 2)

  return (
    <div ref={rootRef} className={`notch ${className ?? ''}`}>
      <svg className="notch-bg" width={box.w} height={box.h} aria-hidden="true">
        {d ? <path d={d} strokeWidth={stroke} /> : null}
      </svg>
      <div ref={tabRef} className="notch-tab">
        {tab}
      </div>
      {aside ? (
        <div className="notch-aside" style={{ left: box.tw + fillet + 16, height: box.th }}>
          {aside}
        </div>
      ) : null}
      <div className="notch-body">{children}</div>
    </div>
  )
}

function framePath({ w, h, tw, th }: Box, R0: number, r0: number, f0: number, s: number): string {
  if (!w || !h || !tw || !th) return ''
  const R = Math.max(0, Math.min(R0, (h - th) / 2 - s, (w - tw) / 3))
  const r = Math.max(0, Math.min(r0, th / 2, tw / 2))
  const f = Math.max(0, Math.min(f0, th - r - s, w - tw - R - s))
  const tx = tw - s
  return [
    `M${s} ${s + r}`,
    `A${r} ${r} 0 0 1 ${s + r} ${s}`,
    `H${tx - r}`,
    `A${r} ${r} 0 0 1 ${tx} ${s + r}`,
    `V${th - f}`,
    `A${f} ${f} 0 0 0 ${tx + f} ${th}`,
    `H${w - s - R}`,
    `A${R} ${R} 0 0 1 ${w - s} ${th + R}`,
    `V${h - s - R}`,
    `A${R} ${R} 0 0 1 ${w - s - R} ${h - s}`,
    `H${s + R}`,
    `A${R} ${R} 0 0 1 ${s} ${h - s - R}`,
    'Z',
  ].join(' ')
}
