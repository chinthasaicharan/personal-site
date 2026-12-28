import type { SaveState, ScoreRecord } from '../engine/types'

const STORAGE_KEY = 'diamond-rush-site/save-state-v1'
const MAX_HISTORY = 50

// Injectable backing store (defaults to localStorage; override in tests)
export interface Store {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

const browserStore: Store = {
  getItem: (k) => localStorage.getItem(k),
  setItem: (k, v) => localStorage.setItem(k, v),
  removeItem: (k) => localStorage.removeItem(k),
}

function isValidSaveState(v: unknown): v is SaveState {
  if (typeof v !== 'object' || v === null) return false
  const s = v as Record<string, unknown>
  if (s.version !== 1) return false
  if (!Array.isArray(s.unlockedEntries)) return false
  if (typeof s.bestScores !== 'object' || s.bestScores === null) return false
  if (!Array.isArray(s.scoreHistory)) return false
  return true
}

function cloneDefault(): SaveState {
  return {
    version: 1,
    unlockedEntries: [],
    bestScores: {},
    scoreHistory: [],
  }
}

export class SaveStateRepository {
  private _store: Store
  private _memoryFallback = false
  private _inMemoryState: SaveState = cloneDefault()

  constructor(store: Store = browserStore) {
    this._store = store
    // Test if the store is actually writable (private mode / quota)
    try {
      this._store.setItem('__dr_test__', '1')
      this._store.removeItem('__dr_test__')
    } catch {
      this._memoryFallback = true
    }
  }

  get isMemoryFallback(): boolean { return this._memoryFallback }

  load(): SaveState {
    if (this._memoryFallback) return this._inMemoryState

    try {
      const raw = this._store.getItem(STORAGE_KEY)
      if (!raw) return cloneDefault()
      const parsed: unknown = JSON.parse(raw)
      if (!isValidSaveState(parsed)) return cloneDefault()

      // Drop orphan score records (levelId must still exist in bestScores context)
      // — actual orphan pruning is done by callers who know the valid level ids.
      return parsed
    } catch {
      return cloneDefault()
    }
  }

  save(state: SaveState): void {
    if (this._memoryFallback) {
      this._inMemoryState = state
      return
    }
    try {
      this._store.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch (e) {
      console.error('[saveState] Write failed (quota?)', e)
    }
  }

  recordCompletion(levelId: string, rec: ScoreRecord, entryId: string): SaveState {
    const state = this.load()

    // Unlock entry (idempotent)
    if (!state.unlockedEntries.includes(entryId)) {
      state.unlockedEntries = [...state.unlockedEntries, entryId]
    }

    // Best score (never decreases)
    const prev = state.bestScores[levelId] ?? 0
    if (rec.score > prev) {
      state.bestScores = { ...state.bestScores, [levelId]: rec.score }
    }

    // Score history (newest last, capped at 50)
    const history = [...state.scoreHistory, rec]
    state.scoreHistory = history.length > MAX_HISTORY
      ? history.slice(history.length - MAX_HISTORY)
      : history

    this.save(state)
    return state
  }

  pruneOrphanRecords(validLevelIds: Set<string>): SaveState {
    const state = this.load()
    state.scoreHistory = state.scoreHistory.filter(r => validLevelIds.has(r.levelId))
    const pruned: Record<string, number> = {}
    for (const [id, score] of Object.entries(state.bestScores)) {
      if (validLevelIds.has(id)) pruned[id] = score
    }
    state.bestScores = pruned
    this.save(state)
    return state
  }

  reset(): SaveState {
    const fresh = cloneDefault()
    if (this._memoryFallback) {
      this._inMemoryState = fresh
    } else {
      this._store.removeItem(STORAGE_KEY)
    }
    return fresh
  }
}
