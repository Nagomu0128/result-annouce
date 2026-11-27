import { useEffect, useRef, useState, type CSSProperties } from 'react'

type Props = {
  seconds: number
  /** 0 になったら1回だけ呼ばれる */
  onDone: () => void
}

/** 残り秒数をリングと数字で表示するカウントダウン。マウントした時点から数え始める */
export function Countdown({ seconds, onDone }: Props) {
  const [left, setLeft] = useState(seconds)
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  useEffect(() => {
    const end = performance.now() + seconds * 1000
    setLeft(seconds)
    const id = window.setInterval(() => {
      const ms = end - performance.now()
      setLeft(Math.max(0, Math.ceil(ms / 1000)))
      if (ms <= 0) {
        window.clearInterval(id)
        onDoneRef.current()
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [seconds])

  return (
    <span className="countdown" style={{ '--dur': `${seconds}s` } as CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 36 36">
        <circle className="countdown-track" cx="18" cy="18" r="15" />
        <circle key={seconds} className="countdown-bar" cx="18" cy="18" r="15" pathLength={100} />
      </svg>
      <span className="countdown-num mono">{left}</span>
    </span>
  )
}
