import { Tile } from './types'
import type { LevelDef, EngineState, Direction, MoveResult, Position } from './types'
import { parseGrid } from './levelLoader'

const HEARTS_START = 3

function findPlayer(grid: Tile[][]): Position {
  for (let y = 0; y < grid.length; y++)
    for (let x = 0; x < grid[y].length; x++)
      if (grid[y][x] === Tile.Player) return { x, y }
  throw new Error('No player tile in grid')
}

function findCheckpoint(grid: Tile[][]): Position {
  for (let y = 0; y < grid.length; y++)
    for (let x = 0; x < grid[y].length; x++)
      if (grid[y][x] === Tile.Checkpoint) return { x, y }
  return findPlayer(grid)
}

export class TileEngine {
  private _state: EngineState
  private _levelDef: LevelDef

  constructor(level: LevelDef) {
    this._levelDef = level
    const grid = parseGrid(level.grid)
    const player = findPlayer(grid)
    const respawn = findCheckpoint(grid)
    this._state = {
      grid,
      player,
      respawn,
      red: 0,
      purple: 0,
      hearts: HEARTS_START,
      doorOpen: false,
      status: 'playing',
      elapsedMs: 0,
      deaths: 0,
      activatedPlates: new Set<string>(),
      boulderKilledThisTick: false,
    }
  }

  get state(): EngineState { return this._state }

  // ── requestMove ────────────────────────────────────────────────────────────
  requestMove(dir: Direction): MoveResult {
    if (this._state.status !== 'playing') return { kind: 'blocked' }

    const { x, y } = this._state.player
    const dx = dir === 'right' ? 1 : dir === 'left' ? -1 : 0
    const dy = dir === 'down'  ? 1 : dir === 'up'   ? -1 : 0
    const nx = x + dx, ny = y + dy

    const grid = this._state.grid
    if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length)
      return { kind: 'blocked' }

    const target = grid[ny][nx]

    switch (target) {
      case Tile.Wall:
        return { kind: 'blocked' }

      case Tile.Empty:
      case Tile.PressurePlate: {
        this._movePlayer(x, y, nx, ny)
        return { kind: 'moved' }
      }

      case Tile.Checkpoint: {
        this._state.respawn = { x: nx, y: ny }
        this._movePlayer(x, y, nx, ny)
        return { kind: 'moved' }
      }

      case Tile.Dirt: {
        grid[ny][nx] = Tile.Player
        grid[y][x] = Tile.Empty
        this._state.player = { x: nx, y: ny }
        return { kind: 'dug' }
      }

      case Tile.Boulder: {
        // Horizontal push only
        if (dy !== 0) return { kind: 'blocked' }
        const bx = nx + dx, by = ny
        if (bx < 0 || bx >= grid[0].length) return { kind: 'blocked' }
        const dest = grid[by][bx]
        if (dest !== Tile.Empty && dest !== Tile.PressurePlate) return { kind: 'blocked' }
        // Place boulder first, then move player into old boulder cell
        grid[by][bx] = Tile.Boulder
        if (dest === Tile.PressurePlate) {
          this._state.activatedPlates.add(`${bx},${by}`)
          this._evaluatePlateDoors()
        }
        grid[ny][nx] = Tile.Player
        grid[y][x] = Tile.Empty
        this._state.player = { x: nx, y: ny }
        return { kind: 'pushed' }
      }

      case Tile.RedDiamond: {
        grid[ny][nx] = Tile.Player
        grid[y][x] = Tile.Empty
        this._state.player = { x: nx, y: ny }
        this._state.red++
        this._evaluateDoor()
        return { kind: 'collected', tile: Tile.RedDiamond }
      }

      case Tile.PurpleDiamond: {
        grid[ny][nx] = Tile.Player
        grid[y][x] = Tile.Empty
        this._state.player = { x: nx, y: ny }
        this._state.purple++
        return { kind: 'collected', tile: Tile.PurpleDiamond }
      }

      case Tile.Chest: {
        grid[ny][nx] = Tile.Player
        grid[y][x] = Tile.Empty
        this._state.player = { x: nx, y: ny }
        this._state.purple++
        return { kind: 'collected', tile: Tile.Chest }
      }

      case Tile.DoorOpen: {
        this._state.status = 'complete'
        return { kind: 'entered_door' }
      }

      case Tile.DoorClosed:
        return { kind: 'blocked' }

      case Tile.Spikes:
      case Tile.Fire: {
        this._killPlayer()
        return { kind: 'killed' }
      }

      default:
        return { kind: 'blocked' }
    }
  }

  // ── tick ────────────────────────────────────────────────────────────────────
  tick(dtMs: number): EngineState {
    if (this._state.status !== 'playing') return this._state
    this._state.elapsedMs += dtMs
    this._state.boulderKilledThisTick = false
    this._applyGravity()
    return this._state
  }

  // ── Gravity ────────────────────────────────────────────────────────────────
  private _applyGravity() {
    const grid = this._state.grid
    const rows = grid.length
    const cols = grid[0].length

    // Scan bottom-up so boulders cascade correctly in one pass
    for (let y = rows - 2; y >= 0; y--) {
      for (let x = 0; x < cols; x++) {
        if (grid[y][x] !== Tile.Boulder) continue
        const below = grid[y + 1][x]

        if (below === Tile.Empty) {
          grid[y + 1][x] = Tile.Boulder
          grid[y][x] = Tile.Empty

        } else if (below === Tile.PressurePlate) {
          grid[y + 1][x] = Tile.Boulder
          grid[y][x] = Tile.Empty
          const key = `${x},${y + 1}`
          if (!this._state.activatedPlates.has(key)) {
            this._state.activatedPlates.add(key)
            this._evaluatePlateDoors()
          }

        } else if (below === Tile.Player) {
          // ── FIX: kill player first (restores their cell), THEN place boulder ──
          this._killPlayer()
          // After kill: player cell is now Tile.Empty (respawn was set) or status=dead
          // Place boulder where player was
          grid[y + 1][x] = Tile.Boulder
          grid[y][x] = Tile.Empty
          this._state.boulderKilledThisTick = true
        }
      }
    }
  }

  // ── Door evaluation ────────────────────────────────────────────────────────
  private _evaluateDoor() {
    const open = this._state.red >= this._levelDef.required
    if (open === this._state.doorOpen) return
    this._state.doorOpen = open
    for (let y = 0; y < this._state.grid.length; y++) {
      for (let x = 0; x < this._state.grid[y].length; x++) {
        if (open && this._state.grid[y][x] === Tile.DoorClosed)
          this._state.grid[y][x] = Tile.DoorOpen
        else if (!open && this._state.grid[y][x] === Tile.DoorOpen)
          this._state.grid[y][x] = Tile.DoorClosed
      }
    }
  }

  private _evaluatePlateDoors() {
    for (let y = 0; y < this._state.grid.length; y++)
      for (let x = 0; x < this._state.grid[y].length; x++)
        if (this._state.grid[y][x] === Tile.DoorClosed) {
          this._state.grid[y][x] = Tile.DoorOpen
          this._state.doorOpen = true
        }
  }

  // ── Kill ───────────────────────────────────────────────────────────────────
  private _killPlayer() {
    this._state.hearts--
    this._state.deaths++

    // Clear player from current cell first
    const { x, y } = this._state.player
    this._state.grid[y][x] = Tile.Empty

    if (this._state.hearts <= 0) {
      this._state.status = 'dead'
    } else {
      // Respawn at checkpoint — place player there
      const { x: rx, y: ry } = this._state.respawn
      this._state.grid[ry][rx] = Tile.Player
      this._state.player = { x: rx, y: ry }
    }
  }

  private _movePlayer(fx: number, fy: number, tx: number, ty: number) {
    this._state.grid[ty][tx] = Tile.Player
    this._state.grid[fy][fx] = Tile.Empty
    this._state.player = { x: tx, y: ty }
  }
}

export function computeScore(diamonds: number, seconds: number, deaths: number): number {
  return Math.max(0, diamonds * 100 + Math.max(0, 1000 - seconds * 5) - deaths * 250)
}
