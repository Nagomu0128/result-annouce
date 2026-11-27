import type { Team } from './storage'

export type ReelItem = { key: string; team: Team }

export type Reel = {
  items: ReelItem[]
  /** 回転開始時に中央に表示される行 */
  startIndex: number
  /** 停止時に中央に来る行（= 発表チーム） */
  targetIndex: number
}

/** 中央行の上下に見える行数（表示は 2 + 1 + 2 = 5 行） */
export const VISIBLE_PAD = 2

/** チーム数が少なくても最低これだけの行が流れるようにする */
const DEFAULT_MIN_ROWS = 70

export function shuffle<T>(arr: readonly T[], rng: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 画面に見えている行数 */
export const VISIBLE_ROWS = VISIBLE_PAD * 2 + 1

export type BuildReelOptions = {
  rng?: () => number
  minRows?: number
  /**
   * 回転開始時に見えている行（上から VISIBLE_ROWS 行）。
   * 前回の停止画面をそのまま渡すと、そこから途切れずに次の回転を始められる。
   * teams に含まれないチーム（発表済みのチーム）が入っていてもよい。
   */
  from?: readonly Team[]
}

/**
 * スロットに流すチーム列を作る。
 * 全チームをシャッフルして何周か並べ、最後の周に含まれる発表チームを停止位置にする。
 * 隣り合う行が同じチームにならないように調整する（チームが2つ以上の場合）。
 */
export function buildReel(teams: readonly Team[], winnerId: string, opts: BuildReelOptions = {}): Reel {
  const n = teams.length
  if (n === 0) throw new Error('teams is empty')
  if (!teams.some((t) => t.id === winnerId)) throw new Error('winner is not in teams')
  const from = opts.from
  if (from && from.length !== VISIBLE_ROWS) throw new Error(`from must have ${VISIBLE_ROWS} rows`)

  const rng = opts.rng ?? Math.random
  const minRows = opts.minRows ?? DEFAULT_MIN_ROWS
  const loops = Math.max(2, Math.ceil(minRows / n))

  const seq: Team[] = []
  const pushLoop = () => {
    const s = shuffle(teams, rng)
    const prev = seq.length ? seq[seq.length - 1] : from?.[from.length - 1]
    if (n > 1 && prev && s[0].id === prev.id) {
      const j = 1 + Math.floor(rng() * (n - 1))
      ;[s[0], s[j]] = [s[j], s[0]]
    }
    seq.push(...s)
  }

  for (let l = 0; l < loops; l++) pushLoop()

  const lastLoopStart = (loops - 1) * n
  let target = -1
  for (let i = lastLoopStart; i < seq.length; i++) {
    if (seq[i].id === winnerId) {
      target = i
      break
    }
  }

  // 停止後も下に VISIBLE_PAD 行見えるように足す
  while (seq.length < target + VISIBLE_PAD + 1) pushLoop()

  if (from) {
    // 前回の停止画面（中央 = from[VISIBLE_PAD]）から回り始める
    const all = [...from, ...seq.slice(0, target + VISIBLE_PAD + 1)]
    return {
      items: all.map((team, i) => ({ key: `${i}-${team.id}`, team })),
      startIndex: VISIBLE_PAD,
      targetIndex: from.length + target,
    }
  }

  // 開始時に上に VISIBLE_PAD 行見えるように先頭へ足す（隣接重複を避ける）
  const leadPool = shuffle(teams, rng)
  const lead: Team[] = []
  let next = seq[0]
  for (let i = 0; i < VISIBLE_PAD; i++) {
    const pick =
      n > 1
        ? (leadPool.find((t) => t.id !== next.id && !lead.includes(t)) ??
          leadPool.find((t) => t.id !== next.id)!)
        : leadPool[0]
    lead.unshift(pick)
    next = pick
  }

  const all = [...lead, ...seq.slice(0, target + VISIBLE_PAD + 1)]
  return {
    items: all.map((team, i) => ({ key: `${i}-${team.id}`, team })),
    startIndex: VISIBLE_PAD,
    targetIndex: VISIBLE_PAD + target,
  }
}

/** 停止した状態で見えている行（次の回転の from に渡す） */
export function visibleAtTarget(reel: Reel): Team[] {
  return reel.items
    .slice(reel.targetIndex - VISIBLE_PAD, reel.targetIndex + VISIBLE_PAD + 1)
    .map((it) => it.team)
}

// ---- 回転のイージング ----
// 最初の RAMP 区間で一気に加速し、その後は (1-u)^POW で長く減速していく。
// 終盤はゆっくり 1 行ずつ進むので「止まりそうで止まらない」ドキドキ感が出る。
const RAMP = 0.06
const POW = 3
const AREA = RAMP / 2 + (1 - RAMP) / (POW + 1)

/** t ∈ [0,1] → 進捗 [0,1]（単調増加, f(0)=0, f(1)=1） */
export function spinProgress(t: number): number {
  if (t <= 0) return 0
  if (t >= 1) return 1
  if (t < RAMP) return (t * t) / (2 * RAMP) / AREA
  const u = (t - RAMP) / (1 - RAMP)
  return (RAMP / 2 + ((1 - RAMP) * (1 - Math.pow(1 - u, POW + 1))) / (POW + 1)) / AREA
}

/** spinProgress の微分（t あたりの進捗速度） */
export function spinVelocity(t: number): number {
  if (t <= 0 || t >= 1) return 0
  if (t < RAMP) return t / RAMP / AREA
  const u = (t - RAMP) / (1 - RAMP)
  return Math.pow(1 - u, POW) / AREA
}

/** 文字幅のおおよその見積もり（全角=1, 半角≈0.58）。長いチーム名の自動縮小に使う */
export function textUnits(s: string): number {
  let u = 0
  for (const ch of s) {
    const c = ch.codePointAt(0) ?? 0
    u += c > 0x2e7f ? 1 : 0.58
  }
  return Math.max(1, u)
}
