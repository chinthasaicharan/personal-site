import type { Rect } from '../engine/types'
import { drawPickaxeSwing, drawCrackStage } from './sprites'

export type AnimationHandle = { cancel: () => void }

// Stage durations in ms
const DUR_STRIKE1 = 100   // pickaxe raised → down (frame 0→1)
const DUR_STRIKE2 = 100   // mid → impact (frame 1→2)
const DUR_CRACKS1 = 100   // hairline cracks
const DUR_CRACKS2 = 150   // medium cracks
const DUR_CRACKS3 = 150   // shatter
const DUR_BURST   = 200   // shard burst
const TOTAL_MS    = DUR_STRIKE1 + DUR_STRIKE2 + DUR_CRACKS1 + DUR_CRACKS2 + DUR_CRACKS3 + DUR_BURST

interface Shard {
  x: number; y: number
  vx: number; vy: number
  size: number; alpha: number
  color: string
}

function spawnShards(cx: number, cy: number, ts: number): Shard[] {
  const shards: Shard[] = []
  const colors = ['#e2b96f', '#7ecfee', '#fff', '#c8a850', '#a0cce0']
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * 2 * i) / 20 + (Math.random() - 0.5) * 0.5
    const speed = ts * 0.8 + Math.random() * ts * 1.2
    shards.push({
      x: cx, y: cy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - ts * 0.5,
      size: 2 + Math.random() * Math.max(2, ts / 6),
      alpha: 1,
      color: colors[i % colors.length],
    })
  }
  return shards
}

export function runMiningAnimation(
  ctx: CanvasRenderingContext2D,
  tile: Rect,
  onComplete: () => void
): AnimationHandle {
  let elapsed = 0
  let shards: Shard[] = []
  let cancelled = false
  let rafId = 0
  let lastNow = performance.now()
  const cx = tile.x + tile.w / 2
  const cy = tile.y + tile.h / 2
  const ts = Math.min(tile.w, tile.h)

  function frame(now: number) {
    if (cancelled) return
    const dt = (now - lastNow) / 1000
    lastNow = now
    elapsed += (now - (now - dt * 1000))

    // Recalculate elapsed properly
    elapsed = now - startTime

    const t = elapsed

    // Screen shake during strike
    let shakeX = 0, shakeY = 0
    if (t < DUR_STRIKE2) {
      const mag = t < DUR_STRIKE1 ? 2 : 1
      shakeX = (Math.random() - 0.5) * mag * 2
      shakeY = (Math.random() - 0.5) * mag * 2
    }

    ctx.save()
    ctx.translate(shakeX, shakeY)

    if (t < DUR_STRIKE1) {
      // Frame 0 — pickaxe raised
      drawPickaxeSwing(ctx, tile.x, tile.y, ts, 0)
    } else if (t < DUR_STRIKE1 + DUR_STRIKE2) {
      // Frame 1 — mid-swing
      drawPickaxeSwing(ctx, tile.x, tile.y, ts, 1)
    } else if (t < DUR_STRIKE1 + DUR_STRIKE2 + DUR_CRACKS1) {
      // Frame 2 — impact
      drawPickaxeSwing(ctx, tile.x, tile.y, ts, 2)
      drawCrackStage(ctx, tile.x, tile.y, ts, 0)
    } else if (t < DUR_STRIKE1 + DUR_STRIKE2 + DUR_CRACKS1 + DUR_CRACKS2) {
      drawCrackStage(ctx, tile.x, tile.y, ts, 1)
    } else if (t < TOTAL_MS - DUR_BURST) {
      drawCrackStage(ctx, tile.x, tile.y, ts, 2)
      // Spawn shards at shatter moment
      if (shards.length === 0) shards = spawnShards(cx, cy, ts)
    } else {
      // Burst — advance shards
      const dtSec = 0.016
      for (const s of shards) {
        s.x  += s.vx * dtSec
        s.y  += s.vy * dtSec
        s.vy += 400 * dtSec   // gravity
        s.alpha -= dtSec * 3
        if (s.alpha <= 0) continue
        ctx.save()
        ctx.globalAlpha = s.alpha
        ctx.fillStyle = s.color
        ctx.fillRect(s.x | 0, s.y | 0, s.size | 0, s.size | 0)
        ctx.restore()
      }
    }

    ctx.restore()

    if (t >= TOTAL_MS) {
      onComplete()
      return
    }

    rafId = requestAnimationFrame(frame)
  }

  const startTime = performance.now()
  rafId = requestAnimationFrame(frame)

  return {
    cancel() {
      cancelled = true
      cancelAnimationFrame(rafId)
    }
  }
}
