// ─── Tile enum ───────────────────────────────────────────────────────────────
export enum Tile {
  Empty         = 0,
  Dirt          = 1,
  Wall          = 2,
  Boulder       = 3,
  RedDiamond    = 4,
  PurpleDiamond = 5,
  Chest         = 6,
  DoorClosed    = 7,
  DoorOpen      = 8,
  Checkpoint    = 9,
  Spikes        = 10,
  Player        = 11,
  Fire          = 12,
  PressurePlate = 13,
}

// ─── World / content types ────────────────────────────────────────────────────
export type WorldId = 'angkor' | 'bavaria' | 'tibet'

export interface LevelDef {
  id: string
  world: WorldId
  title: string
  grid: string[]
  required: number
  unlocksEntryId: string
}

export interface ProfileEntry {
  id: string
  world: WorldId
  kind: 'identity' | 'social' | 'project' | 'job' | 'achievement'
  title: string
  body: string
  link?: string
  unlockedByLevelId: string
}

// ─── Engine state ─────────────────────────────────────────────────────────────
export interface Position { x: number; y: number }

export interface EngineState {
  grid: Tile[][]
  player: Position
  respawn: Position
  red: number
  purple: number
  hearts: number
  doorOpen: boolean
  status: 'playing' | 'dead' | 'complete'
  elapsedMs: number
  deaths: number
  activatedPlates: Set<string>
  // boulderKilled: set true for one tick when a falling boulder crushes the player
  // so the level scene can play the fall animation before resetting
  boulderKilledThisTick: boolean
}

export type Direction = 'up' | 'down' | 'left' | 'right'

export type MoveResult =
  | { kind: 'moved' }
  | { kind: 'blocked' }
  | { kind: 'dug' }
  | { kind: 'pushed' }
  | { kind: 'collected'; tile: Tile }
  | { kind: 'entered_door' }
  | { kind: 'killed' }

// ─── Persistence types ────────────────────────────────────────────────────────
export interface ScoreRecord {
  levelId: string
  score: number
  diamonds: number
  deaths: number
  seconds: number
  at: string    // ISO timestamp
}

export interface SaveState {
  version: 1
  unlockedEntries: string[]
  bestScores: Record<string, number>
  scoreHistory: ScoreRecord[]
}

export const DEFAULT_SAVE_STATE: SaveState = {
  version: 1,
  unlockedEntries: [],
  bestScores: {},
  scoreHistory: [],
}

// ─── Rendering helpers ────────────────────────────────────────────────────────
export interface Rect { x: number; y: number; w: number; h: number }

// ─── Scene interface ──────────────────────────────────────────────────────────
export interface Scene {
  enter(): void
  update(dt: number): void
  render(ctx: CanvasRenderingContext2D, w: number, h: number): void
  exit(): void
}
