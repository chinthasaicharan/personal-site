import type { LevelDef, ProfileEntry, WorldId } from './types'
import { Tile } from './types'

// Character → Tile mapping used in grid strings
const CHAR_MAP: Record<string, Tile> = {
  ' ': Tile.Empty,
  '.': Tile.Dirt,
  '#': Tile.Wall,
  'O': Tile.Boulder,
  'R': Tile.RedDiamond,
  'P': Tile.PurpleDiamond,
  'C': Tile.Chest,
  'D': Tile.DoorClosed,
  'K': Tile.Checkpoint,
  '^': Tile.Spikes,
  'F': Tile.Fire,
  '@': Tile.Player,
  'S': Tile.PressurePlate,
}

export function parseGrid(rows: string[]): Tile[][] {
  return rows.map(row =>
    row.split('').map(ch => {
      const t = CHAR_MAP[ch]
      return t !== undefined ? t : Tile.Wall
    })
  )
}

function isWorldId(v: unknown): v is WorldId {
  return v === 'angkor' || v === 'bavaria' || v === 'tibet'
}

function validateLevel(raw: unknown, index: number): LevelDef | null {
  if (typeof raw !== 'object' || raw === null) {
    console.warn(`[levelLoader] Level at index ${index} is not an object — skipped`)
    return null
  }
  const r = raw as Record<string, unknown>

  if (typeof r.id !== 'string' || !r.id) {
    console.warn(`[levelLoader] Level at index ${index} missing id — skipped`)
    return null
  }
  if (!isWorldId(r.world)) {
    console.warn(`[levelLoader] Level "${r.id}" has invalid world "${String(r.world)}" — skipped`)
    return null
  }
  if (!Array.isArray(r.grid) || r.grid.length === 0 || typeof r.grid[0] !== 'string') {
    console.warn(`[levelLoader] Level "${r.id}" has invalid grid — skipped`)
    return null
  }
  if (typeof r.required !== 'number' || r.required < 0) {
    console.warn(`[levelLoader] Level "${r.id}" has invalid required count — skipped`)
    return null
  }
  if (typeof r.unlocksEntryId !== 'string' || !r.unlocksEntryId) {
    console.warn(`[levelLoader] Level "${r.id}" missing unlocksEntryId — skipped`)
    return null
  }

  return {
    id: r.id,
    world: r.world,
    title: typeof r.title === 'string' ? r.title : r.id,
    grid: r.grid as string[],
    required: r.required,
    unlocksEntryId: r.unlocksEntryId,
  }
}

function validateEntry(raw: unknown, index: number): ProfileEntry | null {
  if (typeof raw !== 'object' || raw === null) {
    console.warn(`[levelLoader] Entry at index ${index} is not an object — skipped`)
    return null
  }
  const r = raw as Record<string, unknown>
  const KINDS = ['identity', 'social', 'project', 'job', 'achievement']

  if (typeof r.id !== 'string' || !r.id) {
    console.warn(`[levelLoader] Entry at index ${index} missing id — skipped`)
    return null
  }
  if (!isWorldId(r.world)) {
    console.warn(`[levelLoader] Entry "${r.id}" has invalid world — skipped`)
    return null
  }
  if (typeof r.kind !== 'string' || !KINDS.includes(r.kind)) {
    console.warn(`[levelLoader] Entry "${r.id}" has invalid kind "${String(r.kind)}" — skipped`)
    return null
  }
  if (typeof r.title !== 'string') {
    console.warn(`[levelLoader] Entry "${r.id}" missing title — skipped`)
    return null
  }
  if (typeof r.body !== 'string') {
    console.warn(`[levelLoader] Entry "${r.id}" missing body — skipped`)
    return null
  }
  if (typeof r.unlockedByLevelId !== 'string' || !r.unlockedByLevelId) {
    console.warn(`[levelLoader] Entry "${r.id}" missing unlockedByLevelId — skipped`)
    return null
  }

  return {
    id: r.id,
    world: r.world,
    kind: r.kind as ProfileEntry['kind'],
    title: r.title,
    body: r.body,
    link: typeof r.link === 'string' ? r.link : undefined,
    unlockedByLevelId: r.unlockedByLevelId,
  }
}

export interface LoadedData {
  levels: LevelDef[]
  entries: ProfileEntry[]
}

export function loadLevels(rawLevels: unknown[]): LevelDef[] {
  return rawLevels
    .map((raw, i) => validateLevel(raw, i))
    .filter((l): l is LevelDef => l !== null)
}

export function loadEntries(rawEntries: unknown[]): ProfileEntry[] {
  return rawEntries
    .map((raw, i) => validateEntry(raw, i))
    .filter((e): e is ProfileEntry => e !== null)
}
