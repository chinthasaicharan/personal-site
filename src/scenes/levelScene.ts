import type { Scene, LevelDef, ScoreRecord, EngineState } from '../engine/types'
import type { SceneManager } from './sceneManager'
import type { AppContext } from '../main'
import { TileEngine, computeScore } from '../engine/tileEngine'
import { Renderer, computeTileSize, setPlayerAnim } from '../render/renderer'
import type { PlayerAnimState } from '../render/renderer'
import { drawLeafParticle } from '../render/sprites'
import { WorldMapScene } from './worldMapScene'

const MOVE_INTERVAL_MS = 160

interface Particle {
  x: number; y: number
  vx: number; vy: number
  size: number; alpha: number
  life: number; maxLife: number
  color: string
}

export class LevelScene implements Scene {
  private _sm: SceneManager
  private _app: AppContext
  private _level: LevelDef
  private _engine!: TileEngine
  private _renderer!: Renderer
  private _timeSinceMove = 0
  private _pendingDir: import('../engine/types').Direction | null = null
  private _startTime = 0
  private _inputCleanup: () => void = () => {}

  private _animState: PlayerAnimState = 'idle'
  private _animFrame  = 0
  private _animTimer  = 0
  private _animDone   = false
  private _facingDir: 0 | 1 = 0

  // Death sequencing — show fall anim before restarting
  private _deathPending = false
  private _deathTimer   = 0
  private static readonly DEATH_DELAY = 0.7

  // Screen flash on death/collect
  private _flashAlpha = 0
  private _flashColor = '#fff'

  private _particles: Particle[] = []

  constructor(sm: SceneManager, app: AppContext, level: LevelDef) {
    this._sm  = sm
    this._app = app
    this._level = level
  }

  enter() {
    this._engine    = new TileEngine(this._level)
    this._renderer  = new Renderer(this._app.gameCanvas)
    this._startTime = performance.now()
    this._timeSinceMove = 0
    this._pendingDir    = null
    this._animState     = 'idle'
    this._animFrame     = 0
    this._animTimer     = 0
    this._animDone      = false
    this._deathPending  = false
    this._deathTimer    = 0
    this._flashAlpha    = 0
    this._particles     = []

    this._app.bgCanvas.classList.add('play-mode')

    const handler = (evt: { kind: string; dir?: import('../engine/types').Direction }) => {
      if (this._deathPending) return   // ignore input during death anim
      if (evt.kind === 'move' && evt.dir) this._pendingDir = evt.dir
      if (evt.kind === 'menu') this._exitToMap()
    }
    this._app.input.on(handler as Parameters<typeof this._app.input.on>[0])
    this._inputCleanup = () => this._app.input.off(handler as Parameters<typeof this._app.input.on>[0])
  }

  exit() {
    this._inputCleanup()
    this._app.bgCanvas.classList.remove('play-mode')
  }

  update(dtSec: number) {
    // ── Death animation delay ───────────────────────────────────────────────
    if (this._deathPending) {
      this._deathTimer += dtSec
      this._advanceAnim(dtSec)
      setPlayerAnim(this._facingDir, this._animState, this._animFrame)
      if (this._deathTimer >= LevelScene.DEATH_DELAY) {
        const st = this._engine.state
        if (st.status === 'dead') {
          this._exitToMap()
        } else {
          // Respawned (had hearts left) — resume play
          this._deathPending = false
          this._setAnim('idle')
        }
      }
      this._updateParticles(dtSec)
      this._flashAlpha = Math.max(0, this._flashAlpha - dtSec * 3)
      return
    }

    const state = this._engine.state

    if (state.status === 'complete') {
      this._handleComplete()
      return
    }

    // ── Tick engine (gravity etc.) ──────────────────────────────────────────
    this._engine.tick(dtSec * 1000)

    // Check if a falling boulder killed the player THIS tick
    if (state.boulderKilledThisTick) {
      this._setAnim('fall')
      this._flashColor = '#ff0000'
      this._flashAlpha = 0.5
      this._deathPending = true
      this._deathTimer   = 0
      this._advanceAnim(dtSec)
      setPlayerAnim(this._facingDir, this._animState, this._animFrame)
      return
    }

    // ── Process pending input ───────────────────────────────────────────────
    this._timeSinceMove += dtSec * 1000
    if (this._timeSinceMove >= MOVE_INTERVAL_MS && this._pendingDir) {
      const dir = this._pendingDir
      this._pendingDir    = null
      this._timeSinceMove = 0

      if (dir === 'right') this._facingDir = 0
      if (dir === 'left')  this._facingDir = 1

      const result = this._engine.requestMove(dir)

      switch (result.kind) {
        case 'dug':
          this._setAnim('dig')
          this._spawnLeafParticles(state)
          break
        case 'pushed':
          this._setAnim('push')
          break
        case 'moved':
        case 'collected':
          this._setAnim('walk')
          if (result.kind === 'collected') {
            this._flashColor = '#cc88ff'
            this._flashAlpha = 0.18
          }
          break
        case 'killed':
          this._setAnim('fall')
          this._flashColor = '#ff0000'
          this._flashAlpha = 0.5
          this._deathPending = true
          this._deathTimer   = 0
          break
        default:
          if (this._animDone) this._setAnim('idle')
      }
    }

    this._advanceAnim(dtSec)
    this._updateParticles(dtSec)
    this._flashAlpha = Math.max(0, this._flashAlpha - dtSec * 2.5)
    setPlayerAnim(this._facingDir, this._animState, this._animFrame)
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const controlsH = 88
    const availH    = h - controlsH
    const state     = this._engine.state
    const rows      = state.grid.length
    const cols      = state.grid[0]?.length ?? 1
    const ts        = computeTileSize(w, availH, cols, rows)

    const camX = Math.max(0, Math.min(
      state.player.x - Math.floor(w / ts / 2),
      cols - Math.ceil(w / ts)
    ))
    const camY = Math.max(0, Math.min(
      state.player.y - Math.floor(availH / ts / 2),
      rows - Math.ceil(availH / ts)
    ))

    this._renderer.resize(w, availH)
    this._renderer.clear('#050e02')
    this._renderer.drawLevel(state, this._level.world, ts, camX, camY)
    this._drawParticles(this._renderer.ctx, camX, camY, ts)

    // Screen flash
    if (this._flashAlpha > 0) {
      this._renderer.ctx.save()
      this._renderer.ctx.globalAlpha = this._flashAlpha
      this._renderer.ctx.fillStyle   = this._flashColor
      this._renderer.ctx.fillRect(0, 0, w, availH)
      this._renderer.ctx.restore()
    }

    this._drawHUD(ctx, w, state)
  }

  // ── Animation ──────────────────────────────────────────────────────────────
  private _setAnim(s: PlayerAnimState) {
    if (this._animState === s) return
    this._animState = s
    this._animFrame = 0
    this._animTimer = 0
    this._animDone  = false
  }

  private _advanceAnim(dt: number) {
    const FPS: Record<PlayerAnimState, number> = {
      idle: 0.45, walk: 0.09, dig: 0.06, push: 0.08, fall: 0.1,
    }
    const MAX: Record<PlayerAnimState, number> = {
      idle: 2, walk: 4, dig: 4, push: 2, fall: 4,
    }
    this._animTimer += dt
    if (this._animTimer >= FPS[this._animState]) {
      this._animTimer -= FPS[this._animState]
      this._animFrame++
      if (this._animFrame >= MAX[this._animState]) {
        if (this._animState === 'walk' || this._animState === 'idle') {
          this._animFrame = 0
        } else {
          this._animFrame = MAX[this._animState] - 1
          this._animDone  = true
          if (this._animState !== 'fall') this._setAnim('idle')
        }
      }
    }
  }

  // ── Particles ──────────────────────────────────────────────────────────────
  private _spawnLeafParticles(state: EngineState) {
    const { x, y } = state.player
    const colors = ['#2a8020', '#3ea030', '#1c5a14', '#50c040', '#a0d060']
    for (let i = 0; i < 7; i++) {
      const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8
      const spd = 50 + Math.random() * 90
      this._particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 3 + Math.random() * 5,
        alpha: 1,
        life: 0.35, maxLife: 0.35,
        color: colors[i % colors.length],
      })
    }
  }

  private _updateParticles(dt: number) {
    for (const p of this._particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += 220 * dt
      p.life -= dt
      p.alpha = Math.max(0, p.life / p.maxLife)
    }
    this._particles = this._particles.filter(p => p.life > 0)
  }

  private _drawParticles(c: CanvasRenderingContext2D, camX: number, camY: number, ts: number) {
    for (const p of this._particles) {
      const sx = (p.x - camX + 0.5) * ts
      const sy = (p.y - camY + 0.5) * ts
      drawLeafParticle(c, sx, sy, p.size * (ts / 20), p.alpha, p.color)
    }
  }

  // ── HUD ────────────────────────────────────────────────────────────────────
  private _drawHUD(ctx: CanvasRenderingContext2D, w: number, state: EngineState) {
    const H = 36
    // Stone HUD bar matching game screenshot
    ctx.fillStyle = '#1a1208'
    ctx.fillRect(0, 0, w, H)
    // Gold border bottom
    ctx.fillStyle = '#8a6a20'
    ctx.fillRect(0, H - 2, w, 2)
    ctx.fillStyle = '#c8a040'
    ctx.fillRect(0, H - 3, w, 1)

    ctx.font = `8px 'Press Start 2P', monospace`
    ctx.textBaseline = 'middle'
    const my = H / 2

    // Hearts — red hearts with shadow
    const heartStr = '♥'.repeat(Math.max(0, state.hearts))
    ctx.fillStyle = '#400'
    ctx.textAlign = 'left'
    ctx.fillText(heartStr, 13, my + 1)
    ctx.fillStyle = '#ff4444'
    ctx.fillText(heartStr, 12, my)

    // Diamond counter — purple gems
    const dStr = `◆${state.red}/${this._level.required}`
    ctx.fillStyle = '#300030'
    ctx.textAlign = 'center'
    ctx.fillText(dStr, w / 2 + 1, my + 1)
    ctx.fillStyle = '#cc66ff'
    ctx.fillText(dStr, w / 2, my)

    // Timer
    const secs = Math.floor((performance.now() - this._startTime) / 1000)
    const tStr  = `${String(secs).padStart(3, '0')}s`
    ctx.fillStyle = '#1a1208'
    ctx.textAlign = 'right'
    ctx.fillText(tStr, w - 11, my + 1)
    ctx.fillStyle = '#e2b96f'
    ctx.fillText(tStr, w - 12, my)
  }

  private _handleComplete() {
    const state = this._engine.state
    const secs  = Math.floor((performance.now() - this._startTime) / 1000)
    const score = computeScore(state.red + state.purple, secs, state.deaths)
    const rec: ScoreRecord = {
      levelId: this._level.id, score,
      diamonds: state.red + state.purple,
      deaths: state.deaths, seconds: secs,
      at: new Date().toISOString(),
    }
    this._app.saveRepo.recordCompletion(this._level.id, rec, this._level.unlocksEntryId)
    showToast(`★ UNLOCKED: ${this._level.title.toUpperCase()}`)
    this._exitToMap()
  }

  private _exitToMap() {
    this._sm.replace(new WorldMapScene(this._sm, this._app))
  }
}

function showToast(msg: string) {
  const el    = document.createElement('div')
  el.className = 'toast'
  el.textContent = msg
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 3200)
}
