import type { Scene } from '../engine/types'
import type { SceneManager } from './sceneManager'
import { StartMenuScene } from './startMenuScene'
import type { AppContext } from '../main'

export class TitleScene implements Scene {
  private _sm: SceneManager
  private _app: AppContext
  private _t = 0
  private _blink = true
  private _ready = false

  constructor(sm: SceneManager, app: AppContext) {
    this._sm = sm
    this._app = app
  }

  enter() {
    this._t = 0
    // Advance to start menu on any input
    const advance = () => {
      if (!this._ready) return
      this._sm.replace(new StartMenuScene(this._sm, this._app))
    }
    this._app.input.on(advance)
    this._cleanup = () => this._app.input.off(advance)
  }

  private _cleanup: () => void = () => {}

  exit() { this._cleanup() }

  update(dt: number) {
    this._t += dt
    this._ready = this._t > 1.2
    this._blink = Math.floor(this._t * 2) % 2 === 0
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {

    // Dark background
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, w, h)

    // Animated scanlines
    for (let y = 0; y < h; y += 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)'
      ctx.fillRect(0, y, w, 2)
    }

    const cx = w / 2

    // Title
    this._drawText(ctx, 'DIAMOND RUSH', cx, h * 0.28, {
      size: Math.min(28, w / 20),
      color: '#e2b96f',
      align: 'center',
      shadow: true,
    })

    // Subtitle — owner name
    this._drawText(ctx, 'PERSONAL SITE', cx, h * 0.28 + Math.min(28, w / 20) * 1.8, {
      size: Math.min(11, w / 50),
      color: '#7ecfee',
      align: 'center',
    })

    // Press any key
    if (this._blink || !this._ready) {
      this._drawText(
        ctx,
        this._ready ? 'PRESS ANY KEY' : '...',
        cx, h * 0.65,
        { size: Math.min(10, w / 60), color: '#aaa', align: 'center' }
      )
    }

    // Version / year
    this._drawText(ctx, '2006 TRIBUTE', cx, h - 32, {
      size: 7, color: '#444', align: 'center',
    })
  }

  private _drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, opts: {
    size: number; color: string; align: CanvasTextAlign; shadow?: boolean
  }) {
    ctx.save()
    ctx.font = `${opts.size}px 'Press Start 2P', monospace`
    ctx.textAlign = opts.align
    ctx.textBaseline = 'top'
    if (opts.shadow) {
      ctx.fillStyle = '#000'
      ctx.fillText(text, x + 2, y + 2)
    }
    ctx.fillStyle = opts.color
    ctx.fillText(text, x, y)
    ctx.restore()
  }
}
