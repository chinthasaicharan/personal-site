import './style/retro.css'
import { SaveStateRepository } from './storage/saveState'
import { loadLevels, loadEntries } from './engine/levelLoader'
import { SceneManager } from './scenes/sceneManager'
import { TitleScene } from './scenes/titleScene'
import { InputMapper } from './ui/inputMapper'
import { Renderer, tickAnimClock } from './render/renderer'
import type { LevelDef, ProfileEntry } from './engine/types'
import levelsRaw from './data/levels.json'
import profileRaw from './data/profile.json'

// ─── App context (shared state passed into every scene) ───────────────────────
export interface AppContext {
  gameCanvas: HTMLCanvasElement
  bgCanvas: HTMLCanvasElement
  levels: LevelDef[]
  entries: ProfileEntry[]
  saveRepo: SaveStateRepository
  input: InputMapper
}

// ─── Boot ─────────────────────────────────────────────────────────────────────
function boot() {
  const gameCanvas = document.getElementById('game-canvas') as HTMLCanvasElement
  const bgCanvas   = document.getElementById('bg-canvas')   as HTMLCanvasElement
  const uiRoot     = document.getElementById('ui-root')     as HTMLDivElement
  const touchRoot  = document.getElementById('touch-controls') as HTMLDivElement

  if (!gameCanvas || !bgCanvas) {
    console.error('Canvas elements not found')
    return
  }

  // Load and validate data
  const levels  = loadLevels(levelsRaw as unknown[])
  const entries = loadEntries((profileRaw as { entries: unknown[] }).entries)

  // Persistence
  const saveRepo = new SaveStateRepository()

  // Prune orphan records against valid level ids
  const validIds = new Set(levels.map(l => l.id))
  saveRepo.pruneOrphanRecords(validIds)

  // Memory-fallback toast
  if (saveRepo.isMemoryFallback) {
    showToast('Storage unavailable — progress will not be saved this session')
  }

  // Input
  const input = new InputMapper()
  input.mountTouchControls(touchRoot)

  const app: AppContext = { gameCanvas, bgCanvas, levels, entries, saveRepo, input }

  // Size canvases to viewport
  function resize() {
    const controlsH = 88
    const w = window.innerWidth
    const h = window.innerHeight - controlsH

    gameCanvas.width  = w
    gameCanvas.height = h
    bgCanvas.width    = w
    bgCanvas.height   = h

    sm.resize(w, h)
  }

  // Scene manager
  const ctx = gameCanvas.getContext('2d')!
  const sm = new SceneManager(ctx, window.innerWidth, window.innerHeight - 88)

  resize()
  window.addEventListener('resize', resize)

  // Wire click/tap → scene
  gameCanvas.addEventListener('click', (e) => {
    const rect = gameCanvas.getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    const scene = (sm as unknown as { _stack: { handleClick?: (x: number, y: number) => void }[] })._stack
    const top = scene[scene.length - 1]
    if (top?.handleClick) top.handleClick(mx, my)
  })

  // Kick off background map scroll on bg canvas
  const bgRenderer = new Renderer(bgCanvas)
  let bgScroll = 0
  const bgLevel = levels[0]
  let lastBgTime = performance.now()

  function bgLoop(now: number) {
    const dt = Math.min((now - lastBgTime) / 1000, 0.1)
    lastBgTime = now
    tickAnimClock(dt)

    if (!bgCanvas.classList.contains('play-mode') && bgLevel) {
      bgScroll += dt * 24   // pixels per second
      const bgWorld = bgLevel.world
      const ts = Math.max(16, Math.floor(bgCanvas.width / (bgLevel.grid[0]?.length ?? 16)))
      bgRenderer.resize(bgCanvas.width, bgCanvas.height)
      bgRenderer.clear('#080808')
      bgRenderer.drawScrollingBg(bgLevel.grid, bgWorld, ts, bgScroll, bgCanvas.width, bgCanvas.height)
    }
    requestAnimationFrame(bgLoop)
  }
  requestAnimationFrame(bgLoop)

  // Start
  sm.push(new TitleScene(sm, app))
  sm.start()

  // Unused reference to keep uiRoot in scope for future DOM overlays
  void uiRoot
}

function showToast(msg: string) {
  const el = document.createElement('div')
  el.className = 'toast'
  el.textContent = msg
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 3100)
}

boot()
