import type { Scene, WorldId } from '../engine/types'
import type { SceneManager } from './sceneManager'
import type { AppContext } from '../main'
import { StartMenuScene } from './startMenuScene'
import { runMiningAnimation } from '../render/miningAnimation'

const WORLD_COLORS: Record<WorldId, { bg: string; border: string }> = {
  angkor:  { bg: '#1a2e0a', border: '#4caf50' },
  bavaria: { bg: '#1a1a3a', border: '#7ecfee' },
  tibet:   { bg: '#0a1a2a', border: '#9b59b6' },
}

const WORLD_LABELS: Record<WorldId, string> = {
  angkor:  'ABOUT & CONTACT',
  bavaria: 'PROJECTS',
  tibet:   'EXPERIENCE & ACHIEVEMENTS',
}

export class ProfileOverlayScene implements Scene {
  private _sm: SceneManager
  private _app: AppContext
  private _world: WorldId | null
  private _animating = false
  private _t = 0
  private _sectionRects: { world: WorldId; x: number; y: number; w: number; h: number }[] = []

  constructor(sm: SceneManager, app: AppContext, world: WorldId | null) {
    this._sm = sm
    this._app = app
    this._world = world
  }

  enter() {
    this._t = 0
    const handler = (evt: { kind: string }) => {
      if (evt.kind === 'menu') this._sm.replace(new StartMenuScene(this._sm, this._app))
    }
    this._app.input.on(handler as Parameters<typeof this._app.input.on>[0])
    this._cleanup = () => this._app.input.off(handler as Parameters<typeof this._app.input.on>[0])
  }

  private _cleanup: () => void = () => {}
  exit() { this._cleanup() }
  update(dt: number) { this._t += dt }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Dark overlay
    ctx.fillStyle = 'rgba(10,10,10,0.92)'
    ctx.fillRect(0, 0, w, h)

    if (this._world === null) {
      this._renderSectionPicker(ctx, w, h)
    } else {
      this._renderSection(ctx, w, h, this._world)
    }
  }

  // ── Section picker (three world tiles) ───────────────────────────────────
  private _renderSectionPicker(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this._drawText(ctx, 'CHOOSE SECTION', w / 2, h * 0.1,
      { size: Math.min(14, w / 44), color: '#e2b96f', align: 'center' })

    const worlds: WorldId[] = ['angkor', 'bavaria', 'tibet']
    const tileW = Math.min(200, w * 0.26)
    const tileH = Math.min(160, h * 0.28)
    const gap = Math.min(32, w * 0.03)
    const totalW = tileW * worlds.length + gap * (worlds.length - 1)
    const startX = w / 2 - totalW / 2
    const tileY = h / 2 - tileH / 2

    this._sectionRects = []

    worlds.forEach((world, i) => {
      const pal = WORLD_COLORS[world]
      const tx = startX + i * (tileW + gap)
      this._sectionRects.push({ world, x: tx, y: tileY, w: tileW, h: tileH })

      const save = this._app.saveRepo.load()
      const entries = this._app.entries.filter(e => e.world === world)
      const unlocked = entries.filter(e => save.unlockedEntries.includes(e.id))
      const prog = `${unlocked.length}/${entries.length} UNLOCKED`

      ctx.fillStyle = pal.bg
      ctx.fillRect(tx, tileY, tileW, tileH)
      ctx.strokeStyle = pal.border
      ctx.lineWidth = 2
      ctx.strokeRect(tx, tileY, tileW, tileH)

      this._drawText(ctx, WORLD_LABELS[world], tx + tileW / 2, tileY + tileH * 0.25,
        { size: Math.min(7, tileW / 25), color: pal.border, align: 'center' })

      this._drawText(ctx, prog, tx + tileW / 2, tileY + tileH * 0.65,
        { size: 6, color: '#aaa', align: 'center' })
    })

    this._drawText(ctx, 'CLICK TILE TO OPEN    ESC BACK', w / 2, h * 0.88,
      { size: 7, color: '#444', align: 'center' })
  }

  // ── Section content ───────────────────────────────────────────────────────
  private _renderSection(ctx: CanvasRenderingContext2D, w: number, h: number, world: WorldId) {
    const pal = WORLD_COLORS[world]
    const save = this._app.saveRepo.load()
    const entries = this._app.entries.filter(e => e.world === world)

    // Header
    ctx.fillStyle = pal.bg
    ctx.fillRect(0, 0, w, 60)
    ctx.strokeStyle = pal.border
    ctx.lineWidth = 2
    ctx.strokeRect(0, 0, w, 60)

    this._drawText(ctx, WORLD_LABELS[world], w / 2, 20,
      { size: Math.min(12, w / 44), color: pal.border, align: 'center' })

    // Entry cards
    const cardW = Math.min(380, w * 0.9)
    const cardH = 90
    const startX = w / 2 - cardW / 2
    let y = 80

    for (const entry of entries) {
      const isUnlocked = save.unlockedEntries.includes(entry.id)
      ctx.fillStyle = isUnlocked ? '#1a1a2e' : '#0d0d0d'
      ctx.fillRect(startX, y, cardW, cardH)
      ctx.strokeStyle = isUnlocked ? pal.border : '#333'
      ctx.lineWidth = 2
      ctx.strokeRect(startX, y, cardW, cardH)

      if (isUnlocked) {
        this._drawText(ctx, entry.title, startX + 16, y + 14,
          { size: 9, color: '#e2b96f', align: 'left' })
        this._drawText(ctx, entry.body.slice(0, 60) + (entry.body.length > 60 ? '...' : ''), startX + 16, y + 36,
          { size: 7, color: '#aaa', align: 'left' })
        if (entry.link) {
          this._drawText(ctx, '→ ' + entry.link, startX + 16, y + 58,
            { size: 6, color: '#7ecfee', align: 'left' })
        }
      } else {
        // Locked placeholder
        this._drawText(ctx, '??? LOCKED', startX + 16, y + 14,
          { size: 9, color: '#555', align: 'left' })
        const level = this._app.levels.find(l => l.unlocksEntryId === entry.id)
        const hint = level ? `DIG IT UP IN ${level.world.toUpperCase()} LEVEL ${level.id}` : 'PLAY TO UNLOCK'
        this._drawText(ctx, hint, startX + 16, y + 42,
          { size: 6, color: '#444', align: 'left' })
      }

      y += cardH + 10
      if (y > h - 100) break  // simple clipping
    }

    this._drawText(ctx, 'ESC BACK', w / 2, h - 40,
      { size: 7, color: '#444', align: 'center' })
  }

  // ── Interaction ───────────────────────────────────────────────────────────
  handleClick(mx: number, my: number) {
    if (this._animating) return

    if (this._world !== null) {
      // Back
      this._world = null
      return
    }

    for (const rect of this._sectionRects) {
      if (mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h) {
        this._animating = true
        const ctx = this._app.gameCanvas.getContext('2d')!
        runMiningAnimation(ctx, rect, () => {
          this._animating = false
          this._world = rect.world
        })
        break
      }
    }
  }

  private _drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
    opts: { size: number; color: string; align: CanvasTextAlign }) {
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
