import confetti from 'canvas-confetti'
import { CONFETTI_COLORS } from './brand'

// GDG ロゴのピル型をモチーフにした紙吹雪
let pillShape: confetti.Shape | null = null
function getPill(): confetti.Shape | null {
  if (pillShape) return pillShape
  try {
    pillShape = confetti.shapeFromPath({ path: 'M4 0h12a4 4 0 0 1 0 8H4a4 4 0 0 1 0-8z' })
  } catch {
    pillShape = null
  }
  return pillShape
}

/**
 * クラッカー演出。画面の左下・右下から斜め上へ連続発射し、中央でも弾ける。
 * 戻り値の関数で途中停止できる（clearScreen = false なら発射だけ止めて、舞っている紙吹雪は残す）。
 */
export function celebrate(): (clearScreen?: boolean) => void {
  const reduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const scale = reduce ? 0.25 : 1
  const pill = getPill()
  const shapes: confetti.Shape[] = pill ? ['square', 'circle', pill] : ['square', 'circle']

  const base: confetti.Options = {
    colors: CONFETTI_COLORS,
    shapes,
    ticks: 320,
    gravity: 0.9,
    scalar: 1.25,
    zIndex: 60,
  }

  const cannon = (side: 0 | 1, count: number, velocity: number) => {
    void confetti({
      ...base,
      particleCount: Math.max(4, Math.round(count * scale)),
      angle: side === 0 ? 62 : 118,
      spread: 48,
      startVelocity: velocity,
      drift: side === 0 ? 0.3 : -0.3,
      origin: { x: side, y: 1 },
    })
  }

  cannon(0, 170, 82)
  cannon(1, 170, 82)

  const timers: number[] = []
  timers.push(
    window.setTimeout(() => {
      void confetti({
        ...base,
        particleCount: Math.round(150 * scale),
        spread: 360,
        startVelocity: 40,
        ticks: 240,
        origin: { x: 0.5, y: 0.45 },
      })
    }, 180),
  )

  let n = 0
  const interval = window.setInterval(() => {
    n++
    cannon(0, 45, 66 + Math.random() * 10)
    cannon(1, 45, 66 + Math.random() * 10)
    if (n >= 9) window.clearInterval(interval)
  }, 330)

  return (clearScreen = true) => {
    window.clearInterval(interval)
    timers.forEach((t) => window.clearTimeout(t))
    if (clearScreen) confetti.reset()
  }
}
