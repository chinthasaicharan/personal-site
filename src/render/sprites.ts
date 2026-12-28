/**
 * sprites.ts — Diamond Rush 2006 faithful Canvas 2D tile art.
 *
 * Visual reference: actual game screenshots (Angkor Wat world)
 *   · Floor: bright green leafy vine bushes
 *   · Walls: sandy/tan carved temple stone with sun-face carvings, deep shadow crevices
 *   · Boulders: golden stone sphere with carved Mayan face (eyes, nose, wide mouth)
 *   · Purple diamonds: large bright magenta-purple multi-faceted gems
 *   · Fire: low ground-level orange-yellow spreading flames
 *   · Chest: wooden treasure chest, gold-trim, red highlights
 *   · Character: short chubby explorer, blue jacket, beige hat, white pants
 */

import type { WorldId } from '../engine/types'

// ─── Deterministic per-tile noise (pure, no random) ──────────────────────────
function n(x: number, y: number, s = 0): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.3) * 43758.5453
  return v - Math.floor(v)
}

// ─── Color helpers ────────────────────────────────────────────────────────────
function rgba(r: number, g: number, b: number, a = 1) {
  return `rgba(${r|0},${g|0},${b|0},${a})`
}

// ═══════════════════════════════════════════════════════════════════════════════
//  FLOOR / EMPTY  — bright green vine-covered ground (like in screenshots)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawEmpty(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId) {
  c.save()
  if (world === 'angkor') {
    _drawVineFloor(c, x, y, ts)
  } else if (world === 'bavaria') {
    _drawDungeonFloor(c, x, y, ts)
  } else {
    _drawIceFloor(c, x, y, ts)
  }
  c.restore()
}

function _drawVineFloor(c: CanvasRenderingContext2D, x: number, y: number, ts: number) {
  // Base: deep green
  c.fillStyle = '#1a5010'
  c.fillRect(x, y, ts, ts)

  // Large rounded leaf clusters — the dominant feature from screenshots
  const leafColors = ['#2a8020', '#228018', '#32a028', '#1e6818', '#3ab030']
  for (let i = 0; i < 4; i++) {
    const lx = x + (n(x + i * 7, y) * ts * 0.7 + ts * 0.1) | 0
    const ly = y + (n(x, y + i * 5) * ts * 0.7 + ts * 0.1) | 0
    const lr = Math.max(3, (ts * 0.22 + n(x + i, y + i) * ts * 0.12)) | 0
    c.fillStyle = leafColors[i % leafColors.length]
    c.beginPath()
    // Rounded leaf blob
    c.ellipse(lx, ly, lr, lr * 0.85, n(lx, ly) * Math.PI, 0, Math.PI * 2)
    c.fill()
    // Lighter top-left highlight on leaf
    c.fillStyle = '#50d040'
    c.beginPath()
    c.ellipse(lx - lr * 0.2, ly - lr * 0.2, lr * 0.4, lr * 0.3, 0, 0, Math.PI * 2)
    c.fill()
  }

  // Vine tendrils
  c.strokeStyle = '#1a6010'
  c.lineWidth = Math.max(1, ts / 14)
  for (let i = 0; i < 2; i++) {
    const sx2 = x + n(x + i * 3, y) * ts
    const sy2 = y + n(x, y + i * 3) * ts
    c.beginPath()
    c.moveTo(sx2, sy2)
    c.bezierCurveTo(
      sx2 + ts * 0.3, sy2 - ts * 0.2,
      sx2 - ts * 0.1, sy2 + ts * 0.4,
      sx2 + ts * 0.5, sy2 + ts * 0.3
    )
    c.stroke()
  }
}

function _drawDungeonFloor(c: CanvasRenderingContext2D, x: number, y: number, ts: number) {
  c.fillStyle = '#181420'
  c.fillRect(x, y, ts, ts)
  // Stone flags
  const cols2 = 2, rows2 = 2
  const fw = ts / cols2, fh = ts / rows2
  for (let ry = 0; ry < rows2; ry++) {
    for (let cx2 = 0; cx2 < cols2; cx2++) {
      const fx = x + cx2 * fw, fy = y + ry * fh
      const shade = 0.5 + n(fx, fy) * 0.3
      c.fillStyle = rgba(45 * shade | 0, 40 * shade | 0, 60 * shade | 0)
      c.fillRect(fx + 1, fy + 1, fw - 2, fh - 2)
    }
  }
}

function _drawIceFloor(c: CanvasRenderingContext2D, x: number, y: number, ts: number) {
  c.fillStyle = '#0a1828'
  c.fillRect(x, y, ts, ts)
  // Ice crystals
  c.fillStyle = 'rgba(100,180,255,0.15)'
  c.fillRect(x + 1, y + 1, ts - 2, ts - 2)
  for (let i = 0; i < 3; i++) {
    const px = x + n(x + i, y) * ts
    const py = y + n(x, y + i * 2) * ts
    c.strokeStyle = 'rgba(150,220,255,0.3)'
    c.lineWidth = 1
    c.beginPath()
    c.moveTo(px, py)
    c.lineTo(px + ts * 0.15, py - ts * 0.15)
    c.stroke()
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DIRT — dig-able earth beneath the green surface
// ═══════════════════════════════════════════════════════════════════════════════
export function drawDirt(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId) {
  c.save()
  // In Angkor, "dirt" is the vine/bush layer you dig through
  // Show it as partially crushed green leaves with earth beneath
  if (world === 'angkor') {
    _drawVineFloor(c, x, y, ts)
    // Dark earthy patches showing through — "diggable" indicator
    c.fillStyle = 'rgba(60,30,0,0.4)'
    c.beginPath()
    c.ellipse(x + ts * 0.5, y + ts * 0.6, ts * 0.3, ts * 0.2, 0, 0, Math.PI * 2)
    c.fill()
  } else if (world === 'bavaria') {
    // Purple-grey rubble
    c.fillStyle = '#2e2440'
    c.fillRect(x, y, ts, ts)
    for (let i = 0; i < 8; i++) {
      const px = x + n(x + i * 3, y) * ts
      const py = y + n(x + i, y + i) * ts
      c.fillStyle = i % 2 === 0 ? '#3e3450' : '#1e1430'
      c.fillRect(px | 0, py | 0, 3, 2)
    }
  } else {
    // Packed snow/ice
    c.fillStyle = '#1e3050'
    c.fillRect(x, y, ts, ts)
    c.fillStyle = 'rgba(180,220,255,0.2)'
    c.fillRect(x, y, ts, ts * 0.15)
    for (let i = 0; i < 5; i++) {
      const px = x + n(x + i * 5, y) * ts
      const py = y + n(x + i, y + i * 3) * ts
      c.fillStyle = 'rgba(200,230,255,0.3)'
      c.beginPath()
      c.arc(px | 0, py | 0, 2, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  WALL — carved temple stone (the most important tile from screenshots)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawWall(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId) {
  c.save()
  if (world === 'angkor')  _drawAngkorWall(c, x, y, ts)
  else if (world === 'bavaria') _drawBavariaWall(c, x, y, ts)
  else _drawTibetWall(c, x, y, ts)
  c.restore()
}

function _drawAngkorWall(c: CanvasRenderingContext2D, x: number, y: number, ts: number) {
  // Sandy/tan stone — matches screenshot exactly
  const BASE  = '#c8aa70'
  const LIGHT = '#e0cc90'
  const MID   = '#b89850'
  const DARK  = '#7a6030'
  const MORT  = '#5a4820'

  c.fillStyle = MID
  c.fillRect(x, y, ts, ts)

  // Brick rows — 2 rows, offset
  const bh = ts / 2 | 0
  const bw = ts     // full width bricks in Angkor (large stone blocks)
  for (let row = 0; row < 2; row++) {
    const by = y + row * bh
    // Stone face variation
    const shade = 0.85 + n(x, by) * 0.3
    c.fillStyle = `hsl(42,${50 + n(x + 1, by) * 20}%,${45 + n(x + 2, by) * 15}%)`
    c.fillRect(x + 1, by + 1, bw - 2, bh - 2)

    // Top-left bevel (light)
    c.fillStyle = LIGHT
    c.fillRect(x + 1, by + 1, bw - 2, 2)
    c.fillRect(x + 1, by + 1, 2, bh - 2)

    // Bottom-right shadow
    c.fillStyle = DARK
    c.fillRect(x + 1, by + bh - 3, bw - 2, 2)
    c.fillRect(x + bw - 3, by + 1, 2, bh - 2)

    // Mortar gap
    c.fillStyle = MORT
    c.fillRect(x, by + bh - 1, ts, 2)

    // Stone grain speckles
    for (let i = 0; i < 4; i++) {
      const sx2 = x + 4 + n(x + i * 7, by) * (ts - 8)
      const sy2 = by + 4 + n(x + i * 3, by + i) * (bh - 8)
      c.fillStyle = n(sx2, sy2) > 0.5 ? BASE : DARK
      c.fillRect(sx2 | 0, sy2 | 0, 2, 1)
    }

    // ── Carved sun face on some blocks (the face boulders in screenshots) ──
    if (n(x * 0.1, by * 0.1) > 0.55 && ts >= 24) {
      _drawSunFaceSmall(c, x + ts / 2, by + bh / 2, ts * 0.28)
    }

    // Moss patches (Angkor only)
    if (n(x + 5, by + 3) > 0.6) {
      c.fillStyle = 'rgba(40,120,20,0.45)'
      c.beginPath()
      c.ellipse(
        x + 4 + n(x, by + 1) * (ts - 8),
        by + 3 + n(x + 3, by) * (bh - 6),
        ts * 0.12, ts * 0.07, n(x, by) * Math.PI, 0, Math.PI * 2
      )
      c.fill()
    }
  }

  // Outer edge darkening (ambient occlusion)
  const g = c.createLinearGradient(x, y, x + ts, y)
  g.addColorStop(0, 'rgba(0,0,0,0.25)')
  g.addColorStop(0.08, 'rgba(0,0,0,0)')
  g.addColorStop(0.92, 'rgba(0,0,0,0)')
  g.addColorStop(1, 'rgba(0,0,0,0.25)')
  c.fillStyle = g
  c.fillRect(x, y, ts, ts)
  void shade
}

function _drawSunFaceSmall(c: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  // Stone-carved circular face
  c.save()
  c.fillStyle = '#b89040'
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#8a6820'
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2)
  c.strokeStyle = '#6a5018'; c.lineWidth = 1; c.stroke()
  // Eyes
  c.fillStyle = '#5a3810'
  c.beginPath(); c.ellipse(cx - r * 0.3, cy - r * 0.15, r * 0.2, r * 0.15, 0, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.ellipse(cx + r * 0.3, cy - r * 0.15, r * 0.2, r * 0.15, 0, 0, Math.PI * 2); c.fill()
  // Nose bump
  c.fillStyle = '#a07830'
  c.beginPath(); c.ellipse(cx, cy + r * 0.05, r * 0.15, r * 0.1, 0, 0, Math.PI * 2); c.fill()
  // Wide mouth
  c.strokeStyle = '#5a3810'; c.lineWidth = Math.max(1, r * 0.15)
  c.beginPath(); c.arc(cx, cy + r * 0.1, r * 0.35, 0.2, Math.PI - 0.2); c.stroke()
  c.restore()
}

function _drawBavariaWall(c: CanvasRenderingContext2D, x: number, y: number, ts: number) {
  c.fillStyle = '#1e1c30'
  c.fillRect(x, y, ts, ts)
  const bh = ts / 3 | 0
  for (let row = 0; row < 3; row++) {
    const off = (row % 2) * (ts / 2 | 0)
    const bw  = ts / 2 | 0
    for (let col = -1; col < 3; col++) {
      const bx = x + col * bw + off
      const by = y + row * bh
      c.fillStyle = `hsl(240,${15 + n(bx, by) * 10}%,${18 + n(bx + 1, by) * 8}%)`
      c.fillRect(bx + 1, by + 1, bw - 2, bh - 2)
      c.fillStyle = 'rgba(255,255,255,0.08)'
      c.fillRect(bx + 1, by + 1, bw - 2, 1)
      c.fillStyle = 'rgba(0,0,0,0.5)'
      c.fillRect(bx, by + bh - 1, bw, 1)
      // Water drip stain
      if (n(bx, by) > 0.7) {
        c.fillStyle = 'rgba(30,30,60,0.5)'
        c.fillRect((bx + bw * 0.4) | 0, by + 1, 1, bh - 1)
      }
    }
  }
}

function _drawTibetWall(c: CanvasRenderingContext2D, x: number, y: number, ts: number) {
  c.fillStyle = '#1a2838'
  c.fillRect(x, y, ts, ts)
  const bh = ts / 3 | 0
  for (let row = 0; row < 3; row++) {
    const bw = ts / 2 | 0
    const off = (row % 2) * bw
    for (let col = -1; col < 3; col++) {
      const bx = x + col * bw + off
      const by = y + row * bh
      c.fillStyle = `hsl(210,${25 + n(bx, by) * 10}%,${22 + n(bx, by + 1) * 10}%)`
      c.fillRect(bx + 1, by + 1, bw - 2, bh - 2)
      // Ice frost patch
      if (n(bx + 2, by + 2) > 0.65) {
        c.fillStyle = 'rgba(140,210,255,0.25)'
        c.beginPath()
        c.ellipse(
          bx + bw * 0.5, by + bh * 0.5,
          bw * 0.3, bh * 0.25, 0, 0, Math.PI * 2
        )
        c.fill()
      }
      c.fillStyle = 'rgba(0,0,0,0.5)'
      c.fillRect(bx, by + bh - 1, bw, 1)
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
//  BOULDER — golden Mayan sun-stone face (matches game screenshots exactly)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawBoulder(
  c: CanvasRenderingContext2D, x: number, y: number, ts: number,
  world: WorldId,
  animState: 'idle' | 'falling' | 'rolling' = 'idle',
  _frame = 0
) {
  c.save()
  const cx = x + ts / 2
  let cy = y + ts / 2

  // Colors per world — from screenshots: Angkor = golden, Bavaria = grey, Tibet = blue-ice
  const cfg: Record<WorldId, {outer: string; mid: string; inner: string; shine: string; shadow: string}> = {
    angkor:  { outer: '#7a5820', mid: '#c89040', inner: '#e8b860', shine: '#fff0c0', shadow: '#5a3c0c' },
    bavaria: { outer: '#303040', mid: '#606070', inner: '#808090', shine: '#d0d0e0', shadow: '#181820' },
    tibet:   { outer: '#204060', mid: '#5090c0', inner: '#80b8e0', shine: '#e0f4ff', shadow: '#102030' },
  }
  const { outer, mid, inner, shine, shadow } = cfg[world]

  // Squash on landing
  let sx2 = 1, sy2 = 1
  if (animState === 'falling') { sx2 = 1.18; sy2 = 0.82; cy += ts * 0.09 }

  c.scale(sx2, 1)
  const r = ts * 0.44

  // Drop shadow
  c.fillStyle = 'rgba(0,0,0,0.4)'
  c.beginPath()
  c.ellipse(cx / sx2, cy + r * 0.85, r * 0.7, r * 0.22, 0, 0, Math.PI * 2)
  c.fill()

  // Outer dark ring
  c.fillStyle = outer
  c.beginPath(); c.arc(cx / sx2, cy * sy2 / sy2, r, 0, Math.PI * 2); c.fill()

  // Mid tone
  c.fillStyle = mid
  c.beginPath(); c.arc(cx / sx2 - r * 0.05, cy * sy2 / sy2 - r * 0.05, r * 0.82, 0, Math.PI * 2); c.fill()

  // Inner bright
  c.fillStyle = inner
  c.beginPath(); c.arc(cx / sx2 - r * 0.12, cy * sy2 / sy2 - r * 0.12, r * 0.6, 0, Math.PI * 2); c.fill()

  // Shine spot
  c.fillStyle = shine
  c.beginPath(); c.arc(cx / sx2 - r * 0.28, cy * sy2 / sy2 - r * 0.28, r * 0.2, 0, Math.PI * 2); c.fill()

  // ── Carved Mayan face (authentic DR detail from screenshots) ──────────────
  const fcx = cx / sx2
  const fcy = cy * sy2 / sy2

  if (world === 'angkor') {
    // Golden Mayan sun-face — large prominent face like in screenshots
    c.strokeStyle = shadow; c.lineWidth = Math.max(1, ts / 14)

    // Forehead ridges (3 horizontal lines)
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.arc(fcx, fcy - r * 0.55 + i * r * 0.18, r * (0.5 - i * 0.06), Math.PI * 0.15, Math.PI * 0.85)
      c.stroke()
    }

    // Eyes — large oval sunken eyes
    c.fillStyle = shadow
    c.beginPath(); c.ellipse(fcx - r * 0.28, fcy - r * 0.1, r * 0.2, r * 0.16, -0.2, 0, Math.PI * 2); c.fill()
    c.beginPath(); c.ellipse(fcx + r * 0.28, fcy - r * 0.1, r * 0.2, r * 0.16, 0.2, 0, Math.PI * 2); c.fill()
    // Eye shine
    c.fillStyle = shine
    c.beginPath(); c.arc(fcx - r * 0.22, fcy - r * 0.14, r * 0.06, 0, Math.PI * 2); c.fill()
    c.beginPath(); c.arc(fcx + r * 0.22, fcy - r * 0.14, r * 0.06, 0, Math.PI * 2); c.fill()

    // Nose — broad flat nose
    c.fillStyle = mid
    c.beginPath(); c.ellipse(fcx, fcy + r * 0.08, r * 0.14, r * 0.1, 0, 0, Math.PI * 2); c.fill()

    // Wide open mouth (looks surprised/worried in original)
    c.fillStyle = shadow
    c.beginPath(); c.ellipse(fcx, fcy + r * 0.38, r * 0.3, r * 0.15, 0, 0, Math.PI * 2); c.fill()
    // Teeth
    c.fillStyle = shine
    for (let t2 = 0; t2 < 3; t2++) {
      c.fillRect((fcx - r * 0.18 + t2 * r * 0.18) | 0, (fcy + r * 0.3) | 0, (r * 0.14) | 0, (r * 0.1) | 0)
    }

    // Side decorative marks
    c.strokeStyle = shadow; c.lineWidth = 1
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1
      c.beginPath()
      c.moveTo(fcx + side * r * 0.65, fcy - r * 0.1)
      c.lineTo(fcx + side * r * 0.5, fcy + r * 0.3)
      c.stroke()
    }
  } else {
    // Simple face for other worlds
    c.fillStyle = shadow
    c.beginPath(); c.ellipse(fcx - r * 0.25, fcy - r * 0.1, r * 0.15, r * 0.12, 0, 0, Math.PI * 2); c.fill()
    c.beginPath(); c.ellipse(fcx + r * 0.25, fcy - r * 0.1, r * 0.15, r * 0.12, 0, 0, Math.PI * 2); c.fill()
    c.strokeStyle = shadow; c.lineWidth = Math.max(1, ts / 14)
    c.beginPath(); c.arc(fcx, fcy + r * 0.15, r * 0.25, 0.3, Math.PI - 0.3); c.stroke()
  }

  // Rolling rotation lines
  if (animState === 'rolling') {
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.arc(fcx, fcy, r * 0.6, i * Math.PI * 0.6, i * Math.PI * 0.6 + Math.PI * 0.4)
      c.stroke()
    }
  }

  // Dust puff on landing
  if (animState === 'falling') {
    c.fillStyle = 'rgba(200,180,120,0.5)'
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI
      const dr = r * 0.9
      c.beginPath()
      c.arc(fcx + Math.cos(ang) * dr, cy + Math.sin(ang) * dr * 0.4 + r * 0.5, r * 0.08, 0, Math.PI * 2)
      c.fill()
    }
  }

  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  PURPLE DIAMOND — large bright magenta gems (dominant in screenshots)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawPurpleDiamond(
  c: CanvasRenderingContext2D, x: number, y: number, ts: number,
  _world: WorldId, t = 0
) {
  c.save()
  const cx = x + ts / 2, cy = y + ts / 2
  const pulse = 0.88 + Math.sin(t * 3.5 + cx * 0.1) * 0.12
  const r = ts * 0.42 * pulse

  // Outer glow halo
  c.save()
  c.shadowColor = '#cc00ff'
  c.shadowBlur  = ts * 0.6

  // 8 pointed gem shape (like in screenshots — large faceted)
  // Bottom point
  c.fillStyle = '#6600aa'
  c.beginPath()
  c.moveTo(cx, cy - r)              // top
  c.lineTo(cx + r * 0.7, cy - r * 0.3)  // upper-right
  c.lineTo(cx + r, cy + r * 0.1)        // right
  c.lineTo(cx + r * 0.6, cy + r * 0.6)  // lower-right
  c.lineTo(cx, cy + r)              // bottom
  c.lineTo(cx - r * 0.6, cy + r * 0.6)  // lower-left
  c.lineTo(cx - r, cy + r * 0.1)        // left
  c.lineTo(cx - r * 0.7, cy - r * 0.3)  // upper-left
  c.closePath()
  c.fill()
  c.restore()

  // Mid bright facet
  c.fillStyle = '#cc44ff'
  c.beginPath()
  c.moveTo(cx, cy - r * 0.85)
  c.lineTo(cx + r * 0.6, cy - r * 0.2)
  c.lineTo(cx + r * 0.7, cy + r * 0.3)
  c.lineTo(cx, cy + r * 0.6)
  c.lineTo(cx - r * 0.7, cy + r * 0.3)
  c.lineTo(cx - r * 0.6, cy - r * 0.2)
  c.closePath()
  c.fill()

  // Top bright facets (the lightest part)
  c.fillStyle = '#ee88ff'
  c.beginPath()
  c.moveTo(cx, cy - r * 0.85)
  c.lineTo(cx + r * 0.4, cy - r * 0.3)
  c.lineTo(cx, cy - r * 0.1)
  c.lineTo(cx - r * 0.4, cy - r * 0.3)
  c.closePath()
  c.fill()

  // Rotating highlight streak
  const ang = t * 1.5
  c.save()
  c.translate(cx, cy); c.rotate(ang)
  c.fillStyle = 'rgba(255,220,255,0.6)'
  c.fillRect(-r * 0.08, -r * 0.7, r * 0.16, r * 0.6)
  c.restore()

  // Sparkle particles
  c.fillStyle = '#fff'
  for (let i = 0; i < 4; i++) {
    const a = t * 2 + i * Math.PI / 2
    const sr = r * 1.2
    c.beginPath()
    c.arc(cx + Math.cos(a) * sr, cy + Math.sin(a) * sr * 0.7, 1.5, 0, Math.PI * 2)
    c.fill()
  }

  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  RED DIAMOND — fire diamond / key gem
// ═══════════════════════════════════════════════════════════════════════════════
export function drawRedDiamond(
  c: CanvasRenderingContext2D, x: number, y: number, ts: number,
  _world: WorldId, t = 0
) {
  c.save()
  const cx = x + ts / 2, cy = y + ts / 2
  const pulse = 0.88 + Math.sin(t * 4 + cx * 0.1) * 0.12
  const r = ts * 0.38 * pulse

  c.save()
  c.shadowColor = '#ff2000'; c.shadowBlur = ts * 0.55

  c.fillStyle = '#aa1000'
  c.beginPath()
  c.moveTo(cx, cy - r)
  c.lineTo(cx + r * 0.7, cy - r * 0.25)
  c.lineTo(cx + r * 0.65, cy + r * 0.55)
  c.lineTo(cx, cy + r)
  c.lineTo(cx - r * 0.65, cy + r * 0.55)
  c.lineTo(cx - r * 0.7, cy - r * 0.25)
  c.closePath(); c.fill()
  c.restore()

  c.fillStyle = '#ee3020'
  c.beginPath()
  c.moveTo(cx, cy - r * 0.8)
  c.lineTo(cx + r * 0.55, cy - r * 0.15)
  c.lineTo(cx + r * 0.5, cy + r * 0.35)
  c.lineTo(cx, cy + r * 0.6)
  c.lineTo(cx - r * 0.5, cy + r * 0.35)
  c.lineTo(cx - r * 0.55, cy - r * 0.15)
  c.closePath(); c.fill()

  c.fillStyle = '#ff8060'
  c.beginPath()
  c.moveTo(cx, cy - r * 0.8)
  c.lineTo(cx + r * 0.35, cy - r * 0.25)
  c.lineTo(cx, cy - r * 0.05)
  c.lineTo(cx - r * 0.35, cy - r * 0.25)
  c.closePath(); c.fill()

  const ang = t * 1.8
  c.save()
  c.translate(cx, cy); c.rotate(ang)
  c.fillStyle = 'rgba(255,200,180,0.65)'
  c.fillRect(-r * 0.07, -r * 0.65, r * 0.14, r * 0.55)
  c.restore()

  c.fillStyle = 'rgba(255,255,255,0.8)'
  c.beginPath(); c.arc(cx - r * 0.25, cy - r * 0.4, r * 0.1, 0, Math.PI * 2); c.fill()

  c.fillStyle = '#fff'
  for (let i = 0; i < 4; i++) {
    const a = t * 2.2 + i * Math.PI / 2
    c.beginPath()
    c.arc(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 0.8, 1.5, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  CHEST — wooden treasure chest with gold trim (like in screenshots)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawChest(c: CanvasRenderingContext2D, x: number, y: number, ts: number, _world: WorldId) {
  c.save()
  const pad = ts * 0.08
  const bx = x + pad, by = y + pad
  const bw = ts - pad * 2, bh = ts - pad * 2
  const lidH = bh * 0.42

  // Shadow
  c.fillStyle = 'rgba(0,0,0,0.35)'
  c.fillRect(bx + 3, by + bh - 2, bw, 4)

  // Chest body (brown wood)
  c.fillStyle = '#6a3410'
  c.fillRect(bx, by + lidH, bw, bh - lidH)

  // Wood planks on body
  c.fillStyle = '#8a4820'
  c.fillRect(bx + 1, by + lidH + 1, bw - 2, (bh - lidH) * 0.4)
  c.fillStyle = '#5a2c0c'
  c.fillRect(bx + 1, by + lidH + (bh - lidH) * 0.6, bw - 2, (bh - lidH) * 0.35)

  // Lid (arched top)
  c.fillStyle = '#7a3c14'
  c.beginPath()
  c.rect(bx, by + lidH * 0.4, bw, lidH * 0.6)
  c.arc(bx + bw / 2, by + lidH * 0.4, bw / 2, Math.PI, 0)
  c.fill()

  // Lid highlight
  c.fillStyle = '#c06030'
  c.beginPath()
  c.arc(bx + bw / 2, by + lidH * 0.35, bw / 2 - 2, Math.PI + 0.1, Math.PI * 2 - 0.1)
  c.fill()

  // Gold metal bands (horizontal)
  c.fillStyle = '#d4a010'
  c.fillRect(bx, by + lidH - 2, bw, 5)       // lid bottom band
  c.fillRect(bx, by + lidH + bh * 0.25, bw, 4)  // body band

  // Gold vertical straps
  c.fillRect(bx + bw * 0.25 - 2, by + lidH, 4, bh - lidH)
  c.fillRect(bx + bw * 0.75 - 2, by + lidH, 4, bh - lidH)

  // Lock plate
  const lx = bx + bw / 2 - bw * 0.1
  const ly = by + lidH - 3
  c.fillStyle = '#e8c020'
  c.fillRect(lx, ly, bw * 0.2, bh * 0.14)

  // Keyhole
  c.fillStyle = '#3a1800'
  c.beginPath(); c.arc(lx + bw * 0.1, ly + bh * 0.06, bw * 0.04, 0, Math.PI * 2); c.fill()
  c.fillRect(lx + bw * 0.07, ly + bh * 0.08, bw * 0.06, bh * 0.05)

  // Red gem decoration (matches screenshot red highlight)
  c.fillStyle = '#cc2000'
  c.beginPath(); c.arc(bx + bw * 0.5, by + lidH * 0.2, bw * 0.1, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#ff5030'
  c.beginPath(); c.arc(bx + bw * 0.47, by + lidH * 0.17, bw * 0.05, 0, Math.PI * 2); c.fill()

  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DOOR CLOSED — heavy iron portcullis gate
// ═══════════════════════════════════════════════════════════════════════════════
export function drawDoorClosed(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId) {
  c.save()
  // Stone arch surround — same as wall
  drawWall(c, x, y, ts, world)

  // Dark interior recess
  const margin = ts * 0.12
  const iw = ts - margin * 2, ih = ts - margin * 1.5
  const ix = x + margin, iy = y + margin * 0.5
  c.fillStyle = '#050a04'
  c.fillRect(ix, iy, iw, ih)

  // Arch top
  c.fillStyle = '#080e06'
  c.beginPath()
  c.rect(ix, iy, iw, ih * 0.4)
  c.arc(ix + iw / 2, iy + ih * 0.4, iw / 2, Math.PI, 0)
  c.fill()

  // Iron portcullis bars
  const barCount = 4
  const barW = Math.max(2, ts / 18)
  c.fillStyle = '#3a3a3a'
  for (let i = 0; i <= barCount; i++) {
    const bx2 = ix + (iw / barCount) * i - barW / 2
    // Left edge highlight
    c.fillStyle = '#585858'
    c.fillRect(bx2, iy, barW, ih)
    c.fillStyle = '#1a1a1a'
    c.fillRect(bx2 + barW - 1, iy, 1, ih)
    // Spike at bottom
    c.fillStyle = '#585858'
    c.beginPath()
    c.moveTo(bx2, iy + ih)
    c.lineTo(bx2 + barW / 2, iy + ih + ts * 0.08)
    c.lineTo(bx2 + barW, iy + ih)
    c.fill()
  }

  // Horizontal cross-braces
  for (let i = 0; i < 2; i++) {
    const by2 = iy + ih * (0.33 + i * 0.33)
    c.fillStyle = '#484848'
    c.fillRect(ix, by2, iw, barW)
    c.fillStyle = '#585858'
    c.fillRect(ix, by2, iw, 1)
    c.fillStyle = '#1a1a1a'
    c.fillRect(ix, by2 + barW - 1, iw, 1)
  }

  // Top rail with chain holes
  c.fillStyle = '#484848'
  c.fillRect(ix, iy, iw, barW * 1.5)
  c.fillStyle = '#686868'
  c.fillRect(ix, iy, iw, 2)

  // Padlock (centered, prominent)
  const lw = ts * 0.2, lh = ts * 0.16
  const lx2 = x + ts / 2 - lw / 2
  const ly2 = y + ts * 0.55
  c.fillStyle = '#c89010'
  c.fillRect(lx2, ly2, lw, lh)
  c.fillStyle = '#e8b820'
  c.fillRect(lx2, ly2, lw, lh * 0.3)
  c.strokeStyle = '#c89010'; c.lineWidth = Math.max(2, ts / 10)
  c.beginPath(); c.arc(lx2 + lw / 2, ly2, lw * 0.3, Math.PI, 0); c.stroke()
  c.fillStyle = '#3a1800'
  c.beginPath(); c.arc(lx2 + lw / 2, ly2 + lh * 0.4, lw * 0.1, 0, Math.PI * 2); c.fill()

  // World patina
  if (world === 'angkor') {
    c.fillStyle = 'rgba(30,100,15,0.3)'
    for (let i = 0; i < 3; i++) {
      c.beginPath(); c.arc(ix + n(x + i, y) * iw, iy + n(x, y + i) * ih, ts * 0.06, 0, Math.PI * 2); c.fill()
    }
  }
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  DOOR OPEN — portcullis raised, glowing portal
// ═══════════════════════════════════════════════════════════════════════════════
export function drawDoorOpen(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId, t = 0) {
  c.save()
  drawWall(c, x, y, ts, world)

  const margin = ts * 0.12
  const iw = ts - margin * 2, ih = ts - margin * 1.5
  const ix = x + margin, iy = y + margin * 0.5

  // Glowing portal interior
  const glowCol: Record<WorldId, [number,number,number]> = {
    angkor:  [80, 220, 60],
    bavaria: [60, 140, 255],
    tibet:   [160, 220, 255],
  }
  const [gr, gg, gb] = glowCol[world]
  const glow = 0.7 + Math.sin(t * 5) * 0.3

  c.fillStyle = rgba(gr * 0.3, gg * 0.3, gb * 0.3)
  c.fillRect(ix, iy, iw, ih)

  // Radial glow
  const grad = c.createRadialGradient(ix + iw / 2, iy + ih / 2, 0, ix + iw / 2, iy + ih / 2, iw * 0.7)
  grad.addColorStop(0, rgba(gr, gg, gb, glow * 0.9))
  grad.addColorStop(0.5, rgba(gr, gg, gb, glow * 0.4))
  grad.addColorStop(1, rgba(gr, gg, gb, 0))
  c.fillStyle = grad
  c.fillRect(ix, iy, iw, ih)

  // Light rays
  c.save()
  c.translate(ix + iw / 2, iy + ih / 2)
  c.strokeStyle = rgba(gr, gg, gb, 0.3)
  c.lineWidth = 2
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + t * 0.5
    c.beginPath(); c.moveTo(0, 0)
    c.lineTo(Math.cos(a) * iw * 0.6, Math.sin(a) * ih * 0.6)
    c.stroke()
  }
  c.restore()

  // Portcullis raised to top
  const raisedH = ts * 0.12
  c.fillStyle = '#3a3a3a'
  for (let i = 0; i <= 4; i++) {
    const bx2 = ix + (iw / 4) * i - 1
    c.fillRect(bx2, iy, 2, raisedH)
  }
  c.fillStyle = '#484848'
  c.fillRect(ix, iy, iw, 3)

  // Motes
  c.fillStyle = rgba(gr, gg, gb, 0.9)
  for (let i = 0; i < 5; i++) {
    const a = t * 1.2 + i * Math.PI * 0.4
    const mx = ix + iw / 2 + Math.cos(a) * iw * 0.25
    const my = iy + ih * 0.5 - ((t * 20 + i * 15) % ih)
    c.beginPath(); c.arc(mx, my, 2, 0, Math.PI * 2); c.fill()
  }
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  PRESSURE PLATE
// ═══════════════════════════════════════════════════════════════════════════════
export function drawPressurePlate(
  c: CanvasRenderingContext2D, x: number, y: number, ts: number,
  world: WorldId, activated: boolean
) {
  c.save()
  // Floor base
  drawEmpty(c, x, y, ts, world)

  const plateW = ts * 0.7, plateH = ts * 0.18
  const px = x + ts * 0.15
  const py = activated ? y + ts * 0.75 : y + ts * 0.72  // press down when activated

  // Plate shadow
  c.fillStyle = 'rgba(0,0,0,0.4)'
  c.fillRect(px + 2, py + 2, plateW, plateH)

  // Plate body
  c.fillStyle = activated ? '#204a10' : '#2a2a3a'
  c.fillRect(px, py, plateW, plateH)
  c.fillStyle = activated ? '#40aa20' : '#4a4a5a'
  c.fillRect(px, py, plateW, plateH * 0.4)

  if (activated) {
    c.save()
    c.shadowColor = '#40ff10'; c.shadowBlur = ts * 0.3
    c.strokeStyle = '#40ff10'; c.lineWidth = 2
    c.strokeRect(px, py, plateW, plateH)
    c.restore()
  }

  // Symbol
  const symX = px + plateW / 2, symY = py + plateH / 2
  c.fillStyle = activated ? '#80ff40' : '#888888'
  c.beginPath()
  c.moveTo(symX, symY - plateH * 0.3)
  c.lineTo(symX + plateH * 0.3, symY)
  c.lineTo(symX, symY + plateH * 0.3)
  c.lineTo(symX - plateH * 0.3, symY)
  c.closePath(); c.fill()
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  CHECKPOINT
// ═══════════════════════════════════════════════════════════════════════════════
export function drawCheckpoint(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId, t = 0) {
  c.save()
  drawEmpty(c, x, y, ts, world)
  const cx = x + ts / 2, cy = y + ts / 2
  const r = ts * 0.36
  const pulse = 0.8 + Math.sin(t * 2.5) * 0.2

  const col: Record<WorldId, string> = { angkor: '#20e060', bavaria: '#2080ff', tibet: '#40c8ff' }

  c.save()
  c.strokeStyle = col[world]; c.lineWidth = Math.max(2, ts / 7)
  c.globalAlpha = pulse * 0.5
  c.beginPath(); c.arc(cx, cy, r * 1.3, 0, Math.PI * 2); c.stroke()
  c.restore()

  c.strokeStyle = col[world]; c.lineWidth = Math.max(2, ts / 6)
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke()

  c.fillStyle = col[world]; c.globalAlpha = 0.2
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill()
  c.globalAlpha = 1

  // Checkmark
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, ts / 10)
  c.lineCap = 'round'; c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(cx - r * 0.35, cy)
  c.lineTo(cx - r * 0.05, cy + r * 0.38)
  c.lineTo(cx + r * 0.42, cy - r * 0.32)
  c.stroke()
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  SPIKES
// ═══════════════════════════════════════════════════════════════════════════════
export function drawSpikes(c: CanvasRenderingContext2D, x: number, y: number, ts: number, world: WorldId) {
  c.save()
  drawEmpty(c, x, y, ts, world)

  // Stone base
  const baseH = ts * 0.35
  c.fillStyle = world === 'angkor' ? '#7a6030' : world === 'bavaria' ? '#2a2840' : '#203040'
  c.fillRect(x, y + ts - baseH, ts, baseH)
  c.fillStyle = world === 'angkor' ? '#a08040' : world === 'bavaria' ? '#3a3850' : '#304050'
  c.fillRect(x, y + ts - baseH, ts, 3)

  // Spikes
  const count = 4
  const sw = ts / count
  const spikeCol = world === 'angkor' ? '#c0a050' : world === 'bavaria' ? '#707080' : '#a0d0f0'
  const shinCol  = world === 'angkor' ? '#e8d090' : world === 'bavaria' ? '#c0c0d0' : '#e0f4ff'
  for (let i = 0; i < count; i++) {
    const sx2 = x + i * sw
    const tipY = y + ts * 0.08
    const baseY = y + ts - baseH + 2
    c.fillStyle = spikeCol
    c.beginPath()
    c.moveTo(sx2 + sw * 0.1, baseY)
    c.lineTo(sx2 + sw * 0.5, tipY)
    c.lineTo(sx2 + sw * 0.9, baseY)
    c.closePath(); c.fill()
    c.fillStyle = shinCol
    c.beginPath()
    c.moveTo(sx2 + sw * 0.5, tipY + 2)
    c.lineTo(sx2 + sw * 0.42, tipY + sw * 0.3)
    c.lineTo(sx2 + sw * 0.5, tipY + sw * 0.35)
    c.closePath(); c.fill()
  }
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  FIRE — ground-level spreading orange flames (like in screenshots)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawFire(c: CanvasRenderingContext2D, x: number, y: number, ts: number, _world: WorldId, t = 0) {
  c.save()
  // Green floor behind fire
  _drawVineFloor(c, x, y, ts)

  // Floor glow
  const grad = c.createRadialGradient(x + ts / 2, y + ts * 0.8, 0, x + ts / 2, y + ts * 0.8, ts * 0.7)
  grad.addColorStop(0, 'rgba(255,120,0,0.6)')
  grad.addColorStop(1, 'rgba(255,60,0,0)')
  c.fillStyle = grad
  c.fillRect(x, y, ts, ts)

  c.save()
  c.shadowColor = '#ff6000'; c.shadowBlur = ts * 0.5

  // 5-layer flickering bezier flames — wide, ground-hugging (matches screenshots)
  const layers = [
    { col: '#cc1500', maxH: 0.85, w: 0.52 },
    { col: '#ee4000', maxH: 0.72, w: 0.42 },
    { col: '#ff7000', maxH: 0.56, w: 0.32 },
    { col: '#ffaa00', maxH: 0.38, w: 0.2  },
    { col: '#ffee80', maxH: 0.2,  w: 0.1  },
  ]

  for (const layer of layers) {
    const flicker = Math.sin(t * 7 + layer.maxH * 11 + x * 0.02) * 0.07
    const h = layer.maxH + flicker
    const halfW = ts * layer.w
    const tipX  = x + ts / 2 + Math.sin(t * 5 + layer.w * 8) * ts * 0.08
    const baseY  = y + ts * 0.95
    const tipY   = y + ts * (1 - h)

    c.fillStyle = layer.col
    c.beginPath()
    c.moveTo(x + ts * 0.1, baseY)
    c.bezierCurveTo(
      x + ts * 0.1 - halfW * 0.3, baseY - ts * h * 0.5,
      tipX - halfW * 0.4, tipY + ts * 0.1,
      tipX, tipY
    )
    c.bezierCurveTo(
      tipX + halfW * 0.4, tipY + ts * 0.1,
      x + ts * 0.9 + halfW * 0.3, baseY - ts * h * 0.5,
      x + ts * 0.9, baseY
    )
    c.closePath(); c.fill()
  }
  c.restore()
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  PLAYER — short chubby explorer (blue jacket, beige hat)
//  Matches Diamond Rush character exactly from screenshots
// ═══════════════════════════════════════════════════════════════════════════════
export function drawPlayer(
  c: CanvasRenderingContext2D,
  x: number, y: number, ts: number,
  dir: 0 | 1 = 0,
  animState: 'idle' | 'walk' | 'dig' | 'push' | 'fall' = 'idle',
  frame = 0
) {
  c.save()
  c.translate(x + ts / 2, y + ts / 2)
  if (dir === 1) c.scale(-1, 1)

  const s = ts / 24  // scale factor — base pixel grid 24×24

  // Idle breathing bob
  let bodyBob = 0
  if (animState === 'idle') {
    bodyBob = -Math.sin(performance.now() / 600) * s * 0.8
  }

  // Walk cycle offsets
  const walkLeg = animState === 'walk'
    ? [0, s * 2.5, 0, -s * 2.5][frame % 4]
    : 0
  const walkArm = animState === 'walk'
    ? [0, -s * 2, 0, s * 2][frame % 4]
    : 0
  const walkBob = animState === 'walk'
    ? [0, -s * 1, 0, -s * 1][frame % 4]
    : 0

  // Push lean
  const pushLean = animState === 'push' ? s * 2.5 : 0

  // Fall — arms up, legs spread
  const fallArmRaise  = animState === 'fall' ? -s * 4 : 0
  const fallLegSpread = animState === 'fall' ? s * 3 : 0

  const baseY = bodyBob + walkBob

  c.save()
  c.translate(pushLean, 0)

  // Drop shadow
  c.fillStyle = 'rgba(0,0,0,0.3)'
  c.beginPath(); c.ellipse(0, s * 11 - baseY, s * 5, s * 1.5, 0, 0, Math.PI * 2); c.fill()

  // ── Legs ──────────────────────────────────────────────────────────────────
  // Beige/white trousers
  c.fillStyle = '#e8dfc0'
  // Left leg
  c.fillRect(-s * 3.5, s * 2 + baseY, s * 3, s * 7 + walkLeg + fallLegSpread)
  // Right leg
  c.fillRect(s * 0.5, s * 2 + baseY, s * 3, s * 7 - walkLeg + fallLegSpread)

  // Brown boots
  c.fillStyle = '#5a2c10'
  c.fillRect(-s * 4, s * 8 + baseY + walkLeg + fallLegSpread, s * 4, s * 2.5)
  c.fillRect(s * 0.2, s * 8 + baseY - walkLeg + fallLegSpread, s * 4, s * 2.5)

  // Boot highlights
  c.fillStyle = '#7a4020'
  c.fillRect(-s * 4, s * 8 + baseY + walkLeg + fallLegSpread, s * 4, s * 0.7)
  c.fillRect(s * 0.2, s * 8 + baseY - walkLeg + fallLegSpread, s * 4, s * 0.7)

  // ── Body (blue jacket — matches game exactly) ──────────────────────────────
  c.fillStyle = '#1858a0'
  c.fillRect(-s * 5, -s * 5 + baseY, s * 10, s * 8)

  // Jacket highlight/lapel
  c.fillStyle = '#2878d0'
  c.fillRect(-s * 5, -s * 5 + baseY, s * 10, s * 1.5)
  c.fillRect(-s * 5, -s * 5 + baseY, s * 2, s * 8)

  // Belt
  c.fillStyle = '#3a1a08'
  c.fillRect(-s * 5, s * 2 + baseY, s * 10, s * 1.5)
  c.fillStyle = '#c89020'
  c.fillRect(-s * 1.2, s * 2.1 + baseY, s * 2.4, s * 1.3)

  // ── Arms ──────────────────────────────────────────────────────────────────
  if (animState === 'dig' && frame < 3) {
    // Dig: right arm swings pickaxe
    const digAngles = [-1.1, -0.4, 0.3][Math.min(frame, 2)]
    c.save()
    c.translate(s * 5, -s * 3 + baseY)
    c.rotate(digAngles)
    // Arm
    c.fillStyle = '#1858a0'
    c.fillRect(-s, 0, s * 2, s * 5)
    c.fillStyle = '#f0c090'
    c.fillRect(-s, s * 4.5, s * 2, s * 2)
    // Pickaxe handle
    c.fillStyle = '#8B4513'
    c.fillRect(-s * 0.5, s * 5, s, s * 7)
    // Head
    c.fillStyle = '#888898'
    c.fillRect(-s * 3, s * 5, s * 3, s * 1.5) // pick left
    c.fillRect(s * 0.5, s * 4.5, s * 3.5, s * 1.5)   // blade right
    c.fillStyle = '#b0b0c0'
    c.fillRect(-s * 3, s * 5, s * 0.8, s * 1.5)   // pick tip
    c.restore()

    // Left arm normal
    c.fillStyle = '#1858a0'
    c.fillRect(-s * 7, -s * 3 + baseY + walkArm, s * 2, s * 6)
    c.fillStyle = '#f0c090'
    c.fillRect(-s * 7, s * 2 + baseY + walkArm, s * 2, s * 2)
  } else {
    // Normal arms
    c.fillStyle = '#1858a0'
    // Left
    c.fillRect(-s * 7, -s * 3 + baseY + walkArm + fallArmRaise, s * 2, s * 6)
    // Right
    c.fillRect(s * 5, -s * 3 + baseY - walkArm + fallArmRaise, s * 2, s * 6)
    // Hands
    c.fillStyle = '#f0c090'
    c.fillRect(-s * 7, s * 2 + baseY + walkArm + fallArmRaise, s * 2, s * 2)
    c.fillRect(s * 5, s * 2 + baseY - walkArm + fallArmRaise, s * 2, s * 2)
  }

  // ── Head ──────────────────────────────────────────────────────────────────
  // Neck
  c.fillStyle = '#f0c090'
  c.fillRect(-s * 1.5, -s * 7 + baseY, s * 3, s * 2.5)

  // Head (round, chubby)
  c.fillStyle = '#f0c090'
  c.beginPath(); c.ellipse(0, -s * 9.5 + baseY, s * 4, s * 4.5, 0, 0, Math.PI * 2); c.fill()

  // Cheek blush
  c.fillStyle = 'rgba(220,100,80,0.3)'
  c.beginPath(); c.ellipse(-s * 2.8, -s * 9 + baseY, s * 1.5, s * 1, 0, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.ellipse(s * 2.8, -s * 9 + baseY, s * 1.5, s * 1, 0, 0, Math.PI * 2); c.fill()

  // Eyes
  c.fillStyle = '#1a1a40'
  c.beginPath(); c.ellipse(-s * 1.6, -s * 10 + baseY, s * 0.9, s * 1, 0, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.ellipse(s * 1.6, -s * 10 + baseY, s * 0.9, s * 1, 0, 0, Math.PI * 2); c.fill()
  // Eye whites
  c.fillStyle = '#fff'
  c.beginPath(); c.arc(-s * 1.3, -s * 10.3 + baseY, s * 0.4, 0, Math.PI * 2); c.fill()
  c.beginPath(); c.arc(s * 1.3, -s * 10.3 + baseY, s * 0.4, 0, Math.PI * 2); c.fill()

  // Mouth — wide smile (from game character)
  c.strokeStyle = '#8a3010'; c.lineWidth = Math.max(1, s * 0.8)
  c.lineCap = 'round'
  c.beginPath(); c.arc(0, -s * 8.5 + baseY, s * 1.5, 0.3, Math.PI - 0.3); c.stroke()

  // Eyebrows (expressive based on state)
  c.strokeStyle = '#6a3010'; c.lineWidth = Math.max(1, s * 0.8)
  if (animState === 'fall' || animState === 'push') {
    // Worried brows (tilted inward)
    c.beginPath(); c.moveTo(-s * 2.5, -s * 11.5 + baseY); c.lineTo(-s * 0.8, -s * 11 + baseY); c.stroke()
    c.beginPath(); c.moveTo(s * 2.5, -s * 11.5 + baseY); c.lineTo(s * 0.8, -s * 11 + baseY); c.stroke()
  } else {
    // Normal brows
    c.beginPath(); c.moveTo(-s * 2.4, -s * 11.5 + baseY); c.lineTo(-s * 0.8, -s * 11.8 + baseY); c.stroke()
    c.beginPath(); c.moveTo(s * 0.8, -s * 11.8 + baseY); c.lineTo(s * 2.4, -s * 11.5 + baseY); c.stroke()
  }

  // ── Hat — beige/tan wide-brim explorer hat ─────────────────────────────────
  // Brim
  c.fillStyle = '#d4b060'
  c.beginPath(); c.ellipse(0, -s * 13 + baseY, s * 5.5, s * 1.2, 0, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#b89040'
  c.beginPath(); c.ellipse(0, -s * 13.3 + baseY, s * 5, s * 0.8, 0, 0, Math.PI * 2); c.fill()

  // Crown
  c.fillStyle = '#c8a050'
  c.beginPath()
  c.rect(-s * 3.2, -s * 17 + baseY, s * 6.4, s * 4.5)
  c.arc(0, -s * 17 + baseY, s * 3.2, Math.PI, 0)
  c.fill()

  // Crown highlight
  c.fillStyle = '#e0c070'
  c.fillRect(-s * 3, -s * 16.8 + baseY, s * 2.5, s * 1.5)

  // Hat band
  c.fillStyle = '#6a4010'
  c.fillRect(-s * 3.2, -s * 13.5 + baseY, s * 6.4, s * 1.2)

  c.restore()
  c.restore()
}

// ═══════════════════════════════════════════════════════════════════════════════
//  LEAF PARTICLE (replaces dirt particle — green leaves for Angkor)
// ═══════════════════════════════════════════════════════════════════════════════
export function drawLeafParticle(
  c: CanvasRenderingContext2D,
  x: number, y: number, size: number, alpha: number, color: string
) {
  c.save()
  c.globalAlpha = alpha
  c.fillStyle = color
  c.translate(x, y)
  c.rotate(alpha * Math.PI * 3)
  c.beginPath()
  c.ellipse(0, 0, size, size * 0.6, 0, 0, Math.PI * 2)
  c.fill()
  // Vein
  c.strokeStyle = 'rgba(0,80,0,0.4)'
  c.lineWidth = 1
  c.beginPath(); c.moveTo(-size, 0); c.lineTo(size, 0); c.stroke()
  c.restore()
}
