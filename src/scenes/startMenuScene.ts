import type { Scene } from '../engine/types'
import type { SceneManager } from './sceneManager'
import type { AppContext } from '../main'
import { WorldMapScene } from './worldMapScene'
import { ProfileOverlayScene } from './profileOverlayScene'
import { runMiningAnimation } from '../render/miningAnimation'

type MenuChoice = 'play' | 'details'

export class StartMenuScene implements Scene {
  private _sm: SceneManager
  private _app: AppContext
  private _selected: MenuChoice | null = null
  private _animating = false
  private _t = 0
  private _tiles: { choice: MenuChoice; label: string; x: number; y: number; w: number; h: number }[] = []

  constructor(sm: SceneManager, app: AppContext) {
    this._sm = sm
    this._app = app
  }

  enter() {
    this._selected = null
    this._animating = false
    this._t = 0

    const handler = (evt: { kind: string }) => {
      if (evt.kind === 'action') this._activateHovered()
    }
    this._app.input.on(handler as Parameters<typeof this._app.input.on>[0])
    this._cleanup = () => this._app.input.off(handler as Parameters<typeof this._app.input.on>[0])
  }

  private _cleanup: () => void = () => {}
  exit() { this._cleanup() }

  update(dt: number) { this._t += dt }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Background
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, w, h)

    const cx = w / 2
    const tileW = Math.min(280, w * 0.38)
    const tileH = Math.min(140, h * 0.22)
    const gap = Math.min(40, w * 0.04)
    const totalW = tileW * 2 + gap
    const tileY = h * 0.42

    // Title
    this._drawText('CHOOSE YOUR PATH', cx, h * 0.12,
      { size: Math.min(14, w / 44), color: '#e2b96f', align: 'center' })

    const tiles = [
      { choice: 'play'    as MenuChoice, label: '⛏  PLAY',         sub: 'UNLOCK THROUGH ADVENTURE', color: '#16213e', border: '#e2b96f' },
      { choice: 'details' as MenuChoice, label: '📜  SEE DETAILS',  sub: 'BROWSE PROFILE DIRECTLY',  color: '#1a1a2e', border: '#7ecfee' },
    ]

    this._tiles = []

    tiles.forEach((tile, i) => {
      const tx = cx - totalW / 2 + i * (tileW + gap)
      const ty = tileY - tileH / 2

      this._tiles.push({ choice: tile.choice, label: tile.label, x: tx, y: ty, w: tileW, h: tileH })

      // Hover pulse
      const isHovered = this._selected === tile.choice
      const pulse = Math.sin(this._t * 3) * 0.3 + 0.7
      const alpha = isHovered ? pulse : 0.85

      ctx.save()
      ctx.globalAlpha = alpha

      // Tile body
      ctx.fillStyle = tile.color
      ctx.fillRect(tx, ty, tileW, tileH)

      // Border
      ctx.strokeStyle = isHovered ? '#fff' : tile.border
      ctx.lineWidth = isHovered ? 3 : 2
      ctx.strokeRect(tx, ty, tileW, tileH)

      // Dirt texture dots
      ctx.fillStyle = 'rgba(255,255,255,0.04)'
      for (let dy = 8; dy < tileH; dy += 10)
        for (let dx = 8; dx < tileW; dx += 10)
          ctx.fillRect(tx + dx, ty + dy, 2, 2)

      ctx.globalAlpha = 1

      // Label
      this._drawText(tile.label, tx + tileW / 2, ty + tileH * 0.3,
        { size: Math.min(11, tileW / 20), color: isHovered ? '#fff' : tile.border, align: 'center' })

      // Sub-label
      this._drawText(tile.sub, tx + tileW / 2, ty + tileH * 0.62,
        { size: 6, color: '#777', align: 'center' })

      ctx.restore()
    })

    // Instruction
    this._drawText('CLICK / TAP / SPACE TO SELECT', cx, h * 0.82,
      { size: 7, color: '#444', align: 'center' })
  }

  // ── Interaction ───────────────────────────────────────────────────────────
  handleClick(mx: number, my: number) {
    if (this._animating) return
    for (const t of this._tiles) {
      if (mx >= t.x && mx <= t.x + t.w && my >= t.y && my <= t.y + t.h) {
        this._mine(t.choice, t)
        break
      }
    }
  }

  private _activateHovered() {
    if (this._animating || !this._selected) return
    const tile = this._tiles.find(t => t.choice === this._selected)
    if (tile) this._mine(tile.choice, tile)
  }

  private _mine(choice: MenuChoice, tile: { x: number; y: number; w: number; h: number }) {
    if (this._animating) return
    this._animating = true

    const canvas = this._app.gameCanvas
    const ctx = canvas.getContext('2d')!
    runMiningAnimation(ctx, { x: tile.x, y: tile.y, w: tile.w, h: tile.h }, () => {
      this._animating = false
      if (choice === 'play') {
        this._sm.replace(new WorldMapScene(this._sm, this._app))
      } else {
        this._sm.replace(new ProfileOverlayScene(this._sm, this._app, null))
      }
    })
  }

  private _drawText(text: string, x: number, y: number, opts: {
    size: number; color: string; align: CanvasTextAlign
  }) {
    const ctx = this._app.gameCanvas.getContext('2d')!
    ctx.save()
    ctx.font = `${opts.size}px 'Press Start 2P', monospace`
    ctx.textAlign = opts.align
    ctx.textBaseline = 'top'
    ctx.fillStyle = '#000'
    ctx.fillText(text, x + 1, y + 1)
    ctx.fillStyle = opts.color
    ctx.fillText(text, x, y)
    ctx.restore()
  }
}
