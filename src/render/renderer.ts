import { Tile } from '../engine/types'
import type { EngineState, WorldId } from '../engine/types'
import {
  drawEmpty, drawDirt, drawWall, drawBoulder,
  drawRedDiamond, drawPurpleDiamond, drawChest,
  drawDoorClosed, drawDoorOpen, drawCheckpoint,
  drawSpikes, drawFire, drawPlayer, drawPressurePlate,
} from './sprites'

// ─── Tile size ────────────────────────────────────────────────────────────────
export function computeTileSize(viewportW: number, viewportH: number, cols: number, rows: number): number {
  const controlsH = 88
  const availH = viewportH - controlsH
  return Math.max(10, Math.min(
    Math.floor(viewportW / cols),
    Math.floor(availH / rows)
  ))
}

// ─── Global animation clock ───────────────────────────────────────────────────
let _globalT = 0
export function tickAnimClock(dt: number) { _globalT += dt }
export function getAnimClock() { return _globalT }

// ─── Player animation state ───────────────────────────────────────────────────
export type PlayerAnimState = 'idle' | 'walk' | 'dig' | 'push' | 'fall'

interface PlayerAnim {
  dir: 0 | 1
  state: PlayerAnimState
  frame: number
}
const _playerAnim: PlayerAnim = { dir: 0, state: 'idle', frame: 0 }

export function setPlayerAnim(dir: 0 | 1, state: PlayerAnimState, frame: number) {
  _playerAnim.dir = dir
  _playerAnim.state = state
  _playerAnim.frame = frame
}

// Legacy compat: keep updatePlayerAnim for any callers that may still use it
export function updatePlayerAnim(dx: number, dy: number, _dt: number) {
  if (dx > 0) _playerAnim.dir = 0
  else if (dx < 0) _playerAnim.dir = 1
  void dy
}

// ─── Renderer class ───────────────────────────────────────────────────────────
export class Renderer {
  private _ctx: CanvasRenderingContext2D
  private _w: number
  private _h: number

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not get 2D context')
    this._ctx = ctx
    this._w = canvas.width
    this._h = canvas.height
  }

  resize(w: number, h: number) {
    this._w = w
    this._h = h
    this._ctx.canvas.width = w
    this._ctx.canvas.height = h
  }

  clear(color = '#080808') {
    this._ctx.fillStyle = color
    this._ctx.fillRect(0, 0, this._w, this._h)
  }

  get ctx(): CanvasRenderingContext2D { return this._ctx }
  get width(): number { return this._w }
  get height(): number { return this._h }

  // ── Draw an entire level grid ───────────────────────────────────────────────
  drawLevel(state: EngineState, world: WorldId, tileSize: number, camX: number, camY: number) {
    const c = this._ctx
    const grid = state.grid
    const t = _globalT
    const cols = Math.ceil(this._w / tileSize) + 2
    const rows = Math.ceil(this._h / tileSize) + 2

    for (let gy = (camY | 0); gy < Math.min(grid.length, (camY | 0) + rows); gy++) {
      for (let gx = (camX | 0); gx < Math.min(grid[gy].length, (camX | 0) + cols); gx++) {
        const tile = grid[gy][gx]
        const sx = (gx - camX) * tileSize | 0
        const sy = (gy - camY) * tileSize | 0
        this._drawTile(c, tile, sx, sy, tileSize, world, t, state, gx, gy)
      }
    }
  }

  private _drawTile(
    c: CanvasRenderingContext2D,
    tile: Tile, sx: number, sy: number, ts: number,
    world: WorldId, t: number, state: EngineState,
    gx: number, gy: number
  ) {
    switch (tile) {
      case Tile.Empty:
        drawEmpty(c, sx, sy, ts, world)
        break
      case Tile.Dirt:
        drawDirt(c, sx, sy, ts, world)
        break
      case Tile.Wall:
        drawWall(c, sx, sy, ts, world)
        break
      case Tile.Boulder:
        drawEmpty(c, sx, sy, ts, world)
        drawBoulder(c, sx, sy, ts, world, 'idle', 0)
        break
      case Tile.RedDiamond:
        drawEmpty(c, sx, sy, ts, world)
        drawRedDiamond(c, sx, sy, ts, world, t)
        break
      case Tile.PurpleDiamond:
        drawEmpty(c, sx, sy, ts, world)
        drawPurpleDiamond(c, sx, sy, ts, world, t)
        break
      case Tile.Chest:
        drawEmpty(c, sx, sy, ts, world)
        drawChest(c, sx, sy, ts, world)
        break
      case Tile.DoorClosed:
        drawDoorClosed(c, sx, sy, ts, world)
        break
      case Tile.DoorOpen:
        drawDoorOpen(c, sx, sy, ts, world, t)
        break
      case Tile.Checkpoint:
        drawEmpty(c, sx, sy, ts, world)
        drawCheckpoint(c, sx, sy, ts, world, t)
        break
      case Tile.Spikes:
        drawSpikes(c, sx, sy, ts, world)
        break
      case Tile.Fire:
        drawEmpty(c, sx, sy, ts, world)
        drawFire(c, sx, sy, ts, world, t)
        break
      case Tile.PressurePlate: {
        const activated = state.activatedPlates.has(`${gx},${gy}`)
        drawPressurePlate(c, sx, sy, ts, world, activated)
        break
      }
      case Tile.Player:
        drawEmpty(c, sx, sy, ts, world)
        drawPlayer(c, sx, sy, ts, _playerAnim.dir, _playerAnim.state, _playerAnim.frame)
        break
      default:
        drawEmpty(c, sx, sy, ts, world)
    }
  }

  // ── Scrolling background (used by bg-canvas behind menus) ──────────────────
  drawScrollingBg(grid: string[], world: WorldId, tileSize: number, scrollY: number, canvasW: number, canvasH: number) {
    const c = this._ctx
    const cols = grid[0]?.length ?? 16
    const rows = grid.length
    const totalH = rows * tileSize
    const offset = scrollY % totalH

    for (let pass = 0; pass < 2; pass++) {
      const baseY = -offset + pass * totalH
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const sy = baseY + gy * tileSize
          if (sy + tileSize < 0 || sy > canvasH) continue
          const sx = gx * tileSize
          if (sx > canvasW) continue
          const ch = grid[gy]?.[gx] ?? ' '
          this._drawBgTile(c, ch, sx, sy, tileSize, world)
        }
      }
    }
  }

  private _drawBgTile(c: CanvasRenderingContext2D, ch: string, x: number, y: number, ts: number, world: WorldId) {
    switch (ch) {
      case '#': drawWall(c, x, y, ts, world); break
      case '.': drawDirt(c, x, y, ts, world); break
      case 'O': drawEmpty(c, x, y, ts, world); drawBoulder(c, x, y, ts, world, 'idle', 0); break
      case 'R': drawEmpty(c, x, y, ts, world); drawRedDiamond(c, x, y, ts, world, _globalT); break
      case 'P': drawEmpty(c, x, y, ts, world); drawPurpleDiamond(c, x, y, ts, world, _globalT); break
      case 'C': drawEmpty(c, x, y, ts, world); drawChest(c, x, y, ts, world); break
      case 'D': drawDoorClosed(c, x, y, ts, world); break
      case 'K': drawEmpty(c, x, y, ts, world); drawCheckpoint(c, x, y, ts, world, _globalT); break
      case '^': drawSpikes(c, x, y, ts, world); break
      case 'F': drawEmpty(c, x, y, ts, world); drawFire(c, x, y, ts, world, _globalT); break
      case '@': drawEmpty(c, x, y, ts, world); drawPlayer(c, x, y, ts, 0, 'idle', 0); break
      case 'S': drawPressurePlate(c, x, y, ts, world, false); break
      default:  drawEmpty(c, x, y, ts, world)
    }
  }

  // ── Retro pixel text ────────────────────────────────────────────────────────
  drawText(text: string, x: number, y: number, opts?: {
    size?: number; color?: string; align?: CanvasTextAlign; shadow?: boolean
  }) {
    const size  = opts?.size  ?? 14
    const color = opts?.color ?? '#e2b96f'
    const align = opts?.align ?? 'left'

    this._ctx.save()
    this._ctx.font = `${size}px 'Press Start 2P', monospace`
    this._ctx.textAlign = align
    this._ctx.textBaseline = 'top'
    if (opts?.shadow !== false) {
      this._ctx.fillStyle = '#000'
      this._ctx.fillText(text, x + 2, y + 2)
    }
    this._ctx.fillStyle = color
    this._ctx.fillText(text, x, y)
    this._ctx.restore()
  }
}
