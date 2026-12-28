import type { Scene, WorldId } from '../engine/types'
import type { SceneManager } from './sceneManager'
import type { AppContext } from '../main'
import { LevelScene } from './levelScene'
import { StartMenuScene } from './startMenuScene'
import { runMiningAnimation } from '../render/miningAnimation'

const WORLDS: { id: WorldId; label: string; theme: string; color: string; border: string }[] = [
  { id: 'angkor',  label: 'ANGKOR',  theme: 'JUNGLE RUINS',   color: '#1a2e0a', border: '#4caf50' },
  { id: 'bavaria', label: 'BAVARIA', theme: 'CASTLE DUNGEONS', color: '#1a1a3a', border: '#7ecfee' },
  { id: 'tibet',   label: 'TIBET',   theme: 'FROZEN CAVES',   color: '#0a1a2a', border: '#9b59b6' },
]

export class WorldMapScene implements Scene {
  private _sm: SceneManager
  private _app: AppContext
  private _t = 0
  private _cursor = 0
  private _animating = false
  private _worldRects: { x: number; y: number; w: number; h: number }[] = []

  constructor(sm: SceneManager, app: AppContext) {
    this._sm = sm
    this._app = app
  }

  enter() {
    this._t = 0
    this._cursor = 0

    const handler = (evt: { kind: string; dir?: string }) => {
      if (evt.kind === 'move') {
        if (evt.dir === 'right') this._cursor = Math.min(WORLDS.length - 1, this._cursor + 1)
        if (evt.dir === 'left')  this._cursor = Math.max(0, this._cursor - 1)
      }
      if (evt.kind === 'action') this._selectWorld(this._cursor)
      if (evt.kind === 'menu')   this._sm.replace(new StartMenuScene(this._sm, this._app))
    }
    this._app.input.on(handler as Parameters<typeof this._app.input.on>[0])
    this._cleanup = () => this._app.input.off(handler as Parameters<typeof this._app.input.on>[0])
  }

  private _cleanup: () => void = () => {}
  exit() { this._cleanup() }
  update(dt: number) { this._t += dt }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, w, h)

    this._drawText(ctx, 'SELECT WORLD', w / 2, h * 0.1,
      { size: Math.min(14, w / 44), color: '#e2b96f', align: 'center' })

    const tileW = Math.min(200, w * 0.26)
    const tileH = Math.min(200, h * 0.32)
    const gap = Math.min(32, w * 0.03)
    const totalW = tileW * WORLDS.length + gap * (WORLDS.length - 1)
    const startX = w / 2 - totalW / 2
    const tileY  = h / 2 - tileH / 2

    this._worldRects = []

    WORLDS.forEach((world, i) => {
      const tx = startX + i * (tileW + gap)
      this._worldRects.push({ x: tx, y: tileY, w: tileW, h: tileH })

      const isSelected = i === this._cursor
      const pulse = Math.sin(this._t * 3) * 0.2 + 0.9

      ctx.save()
      ctx.globalAlpha = isSelected ? pulse : 0.7

      ctx.fillStyle = world.color
      ctx.fillRect(tx, tileY, tileW, tileH)

      ctx.strokeStyle = isSelected ? '#fff' : world.border
      ctx.lineWidth = isSelected ? 3 : 2
      ctx.strokeRect(tx, tileY, tileW, tileH)

      // Completed levels count
      const levels = this._app.levels.filter(l => l.world === world.id)
      const unlocked = levels.filter(l => this._app.saveRepo.load().unlockedEntries.includes(l.unlocksEntryId))
      const progress = `${unlocked.length}/${levels.length}`

      ctx.globalAlpha = 1

      this._drawText(ctx, world.label, tx + tileW / 2, tileY + tileH * 0.25,
        { size: Math.min(10, tileW / 18), color: isSelected ? '#fff' : world.border, align: 'center' })

      this._drawText(ctx, world.theme, tx + tileW / 2, tileY + tileH * 0.5,
        { size: 6, color: '#777', align: 'center' })

      this._drawText(ctx, progress, tx + tileW / 2, tileY + tileH * 0.72,
        { size: 7, color: '#e2b96f', align: 'center' })

      ctx.restore()
    })

    this._drawText(ctx, '← → NAVIGATE    SPACE SELECT    ESC BACK', w / 2, h * 0.88,
      { size: 7, color: '#444', align: 'center' })
  }

  handleClick(mx: number, my: number) {
    this._worldRects.forEach((r, i) => {
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        this._selectWorld(i)
      }
    })
  }

  private _selectWorld(worldIndex: number) {
    if (this._animating) return
    const world = WORLDS[worldIndex]
    const rect = this._worldRects[worldIndex]
    if (!rect) return

    this._animating = true
    const ctx = this._app.gameCanvas.getContext('2d')!
    runMiningAnimation(ctx, rect, () => {
      this._animating = false
      // Show first level of this world
      const levels = this._app.levels.filter(l => l.world === world.id)
      if (levels.length === 0) return
      this._sm.replace(new LevelScene(this._sm, this._app, levels[0]))
    })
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
