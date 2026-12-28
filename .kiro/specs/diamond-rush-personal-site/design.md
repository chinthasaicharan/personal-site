# Design Document — Diamond Rush Personal Site

## Overview

A single-page creative personal site that recreates the look and feel of Gameloft's
Diamond Rush (2006, Java ME) and turns the owner's profile into the game world. The
game canvas fills the full browser viewport — no phone bezel or framed window. On
desktop, a wide pixel-art world map (or a softly blurred/dimmed version of the map)
scrolls behind all screens, and keyboard control hints are displayed in-theme at the
bottom of the viewport. On mobile, the same full-viewport map is used and an
on-screen touch d-pad with action buttons is rendered at the bottom of the screen.
The presentation uses a bitmap-style retro font and Diamond Rush colour palette
throughout.

The start screen offers exactly two choices, rendered as mineable tiles:

1. **Play** — enter the world map and play Boulder Dash-style levels. Completing a
   level unlocks the profile entry mapped to that level and records a score entry.
2. **See Details** — browse the profile sections directly, no play required.

Profile sections are presented as Diamond Rush level entrances (option tiles).
Selecting any tile plays a short, clean mining animation — pickaxe strike, crack
stages across the tile, tile shattering into diamond shards — and only then the
content opens. The animation is the universal "open a thing" gesture across the site.

Deployment target is Netlify from a Vite + TypeScript static build; no server, no
database. All persistence is per-browser via `localStorage`.

Authentic-reference scope (from research of the original game): three themed worlds
(jungle Angkor, castle Bavaria, frozen Tibet), grid-based puzzle rooms, diggable dirt,
pushable and falling boulders, red diamonds gating the exit door, purple diamonds,
chests, a checkpoint circle, spikes/fire hazards, snake and spider enemies, hearts
for lives, and the original's small-screen presentation. The initial release implements
a faithful-feeling core subset (see Engine Rules) and leaves enemies/bosses as
stretch polish.

### Key Decisions

- **Vite + TypeScript, static output.** Modules and typed schemas for levels/entities;
  Netlify serves the built `dist/` with zero dynamic infrastructure.
- **Original assets only.** Gameloft's sprites are copyrighted; the site ships its own
  pixel art plus CC0 tilesets and a freely licensed pixel font (e.g. Press Start 2P or
  an equivalent bitmap-style webfont) to evoke the era without copying assets.
- **Full-viewport canvas, no phone bezel.** The game fills 100 vw × 100 vh on all
  screen sizes. On desktop the tile grid scales to fill the width, with the map
  background always visible. On mobile the same canvas fills the screen and touch
  controls overlay the bottom portion.
- **Responsive layout, two input surfaces.** Desktop shows keyboard control hints
  (`← → ↑ ↓` or `WASD` + `Space`) rendered as retro in-theme key badges fixed to
  the bottom of the viewport. Mobile detects touch capability and renders an
  on-screen d-pad and action button in the same bottom strip, sized for thumbs.
- **Background map scroll.** When the site is at the start menu, world map, or
  profile overlay, the tile map scrolls slowly behind the UI as a living backdrop
  (blurred or dimmed so it does not compete with foreground content). During active
  level play the map is fully sharp and the camera follows the explorer.
- **Two-gate content model.** Profile content is never truly hidden: "See Details"
  always works; "Play" is the gamified path where the same entries are revealed by
  level completion plus score records.
- **Deterministic engine.** The tile engine is a pure simulation step
  (state in, state out) separated from rendering, which makes it testable with
  property-based tests.
- **JSON-driven content.** Profile entries and level layouts are data files, so the
  owner edits content without touching engine code.

## Glossary

- **Tile** — one cell of the level grid (dirt, wall, boulder, red diamond, purple
  diamond, chest, door, checkpoint, spikes, empty).
- **Level** — one grid room plus metadata: required red diamonds, entry mapping,
  par score, world id.
- **World** — themed group of levels; each world maps to one profile section.
- **Profile Section** — a logical group of profile entries: About + Contact,
  Projects, Experience + Achievements.
- **Profile Entry** — one unlockable unit of content (a project, a job, an
  achievement, the name/email/socials card).
- **Unlock State** — the persisted set of profile entry ids revealed through play.
- **Score Record** — one localStorage entry per completed level: diamonds collected,
  deaths, time, and computed score.
- **Mining Animation** — the shared tile-opening animation: pickaxe strike, crack
  overlay stages, shard particle burst, tile removal.
- **Save State** — the full persisted blob: unlocks, score records, per-level bests,
  settings.
- **Scene Manager** — the component that owns the current screen (Boot, Title,
  Start Menu, World Map, Level, Profile Overlay) and scene transitions.

## Architecture

```mermaid
flowchart TD
  subgraph Presentation
    CanvasR[Canvas Pixel Renderer] --- SM[Scene Manager]
    UI[DOM UI Layer - retro CSS]
    Mine[Mining Animation Controller]
  end
  subgraph Core
    Eng[Tile Engine - pure simulation]
    Input[Input Mapper - keys/touch]
    Store[SaveState Repository - localStorage]
  end
  subgraph Data
    Levels[levels.json]
    Profile[profile.json]
  end
  User --> Input --> SM
  SM --> Eng --> CanvasR
  SM --> Mine --> CanvasR
  SM --> UI
  SM --> Store
  SM --> Levels
  UI --> Profile
```

Scene flow:

```mermaid
flowchart LR
  Boot --> Title --> StartMenu
  StartMenu -->|Play| WorldMap --> Level
  StartMenu -->|See Details| SectionTiles
  SectionTiles --> ProfileOverlay
  Level -->|complete| EntryUnlock[Unlock + Score Record] --> WorldMap
```

## Components and Interfaces

### Component Responsibilities

- **Scene Manager** — owns a stack of scenes, forwards update/render/input each frame,
  runs transition effects (tile wipe in the game's palette).
- **Tile Engine** — advances one simulation tick for a level: movement requests,
  digging, pushing, gravity settling, hazard kills, collection, door state.
- **Canvas Pixel Renderer** — draws the current scene at logical resolution;
  pre-rendered tile sprites; camera follows the player within larger grids.
- **Mining Animation Controller** — a small state machine (idle, strike, cracks,
  burst, done) reusable by menu tiles, chest opening, and section tiles.
- **DOM UI Layer** — profile overlays, HUD elements, retro font, keyboard-hint bar
  (desktop) and touch d-pad + action button overlay (mobile). No phone bezel.
- **SaveState Repository** — load/save/reset with validation and fallback.
- **Input Mapper** — keyboard (arrows/WASD) and touch d-pad plus on-screen action
  button; produces direction/intent events only.

### Interfaces

```ts
class TileEngine {
  constructor(level: LevelDef);
  requestMove(dir: 'up'|'down'|'left'|'right'): MoveResult; // applies dig/push/collection
  tick(): EngineState;      // gravity settle + hazard/kill/door evaluation, returns new state
  get state(): EngineState;
}

class SaveStateRepository {
  load(): SaveState;                                  // validated; defaults on any error
  save(s: SaveState): void;                           // throws only on quota, swallowed by caller with toast
  recordCompletion(levelId: string, rec: ScoreRecord, entryId: string): SaveState;
  reset(): SaveState;
}

function runMiningAnimation(tileRect: Rect, onComplete: () => void): AnimationHandle;

// Scene Manager
interface Scene { enter(): void; update(dt: number): void; render(r: Renderer): void; exit(): void; }
class SceneManager { push(s: Scene): void; replace(s: Scene): void; update(dt: number): void; render(): void; }
```

## Data Models

```ts
enum Tile { Empty, Dirt, Wall, Boulder, RedDiamond, PurpleDiamond, Chest, DoorClosed, DoorOpen, Checkpoint, Spikes, Player }

interface LevelDef { id: string; world: 'angkor'|'bavaria'|'tibet'; grid: string[]; required: number; unlocksEntryId: string; }

interface ProfileEntry { id: string; world: 'angkor'|'bavaria'|'tibet'; kind: 'identity'|'social'|'project'|'job'|'achievement'; title: string; body: string; link?: string; }

interface SaveState {
  version: 1;
  unlockedEntries: string[];            // monotonically growing
  bestScores: Record<string, number>;   // levelId -> best score
  scoreHistory: ScoreRecord[];          // newest last, capped at 50
}
interface ScoreRecord { levelId: string; score: number; diamonds: number; deaths: number; seconds: number; at: string; }

interface EngineState { grid: Tile[][]; player: {x:number;y:number}; respawn: {x:number;y:number}; red:number; purple:number; hearts:number; doorOpen:boolean; status: 'playing'|'dead'|'complete'; }
```

## High-Level Design

### Content Mapping (World = Section, Level = Entry)

| World | Theme | Profile Section | Levels unlock |
| --- | --- | --- | --- |
| Angkor | Jungle ruins | About + Contact | identity card (name, email, socials), each social link |
| Bavaria | Castle dungeons | Projects | one level per project entry |
| Tibet | Frozen caves | Experience + Achievements | one level per job and one per achievement |

Level count follows content: `1 + socials` levels in Angkor, `n` in Bavaria,
`jobs + achievements` in Tibet. Level ids are stable strings
(`angkor-01`, `bavaria-02`, `tibet-03`) so persisted unlock/score data never breaks
when content is reordered.

### Start Menu and Mining Animation

- Start menu renders two large mineable tiles: **Play** and **See Details**.
- "See Details" swaps the menu into the section tile grid (three world-themed tiles);
  selecting a section tile plays the mining animation and opens that section's
  profile overlay listing its entries.
- Inside a profile overlay, locked entries (not yet unlocked by play) render as
  cracked tile placeholders labeled "locked — dig it up in Play mode", with a hint of
  which world/level reveals them; unlocked entries render full content.
- Mining animation contract: `runMiningAnimation(tile, onComplete)`; total duration
  ~600ms; stages strike (0-150ms), cracks (150-350ms), burst + shards (350-600ms),
  done (callback). Screen shake of 2 logical px during strike. Audio (optional stretch)
  plays a short chiptune hit.

### Engine Rules (Boulder Dash-style core)

- Grid of tiles; the player moves one cell per input in four directions.
- Moving into dirt digs it (dirt disappears, player occupies the cell).
- Moving into a boulder pushes it one cell if the cell beyond is empty; otherwise the
  move is blocked.
- Gravity pass each tick: a boulder with empty dirt-removed cell below falls one cell;
  a boulder falling onto the player kills the player (lose one heart, respawn at
  checkpoint circle); falling boulders that land emit dust particles.
- Red diamonds are collected by walking over them; purple diamonds likewise.
- The exit door is closed until `redCollected >= level.required`; touching an open
  door completes the level.
- Spikes/fire tiles kill on contact like a falling boulder.
- A checkpoint circle sets respawn; losing the last heart restarts the level, keeping
  the level's score record invalid (no record).
- Score formula: `diamonds * 100 + max(0, 1000 - elapsedSeconds * 5) - deaths * 250`,
  floor at 0. Best score per level is kept; a history list of the latest 50 records
  is appended per completion.

### Persistence Model (localStorage)

Key: `diamond-rush-site/save-state-v1`. Value: JSON-serialized SaveState (schema
below). Writes are debounced (on level completion, unlock, and settings change).
A "Reset progress" action in the menu clears the key and reloads initial state.

## Low-Level Design

### Module Layout

```
src/
  main.ts                  // bootstrap: load data, mount full-viewport canvas, start Scene Manager
  scenes/bootScene.ts titleScene.ts startMenuScene.ts worldMapScene.ts levelScene.ts profileOverlayScene.ts
  engine/tileEngine.ts     // pure simulation
  engine/levelLoader.ts    // parse + validate levels.json into Level instances
  engine/types.ts          // Tile, Level, EngineState, MoveResult
  render/renderer.ts       // canvas drawing, sprite cache, camera, background map scroll
  render/sprites.ts        // sprite sheet registration
  render/miningAnimation.ts
  ui/hud.ts ui/profileUi.ts ui/keyboardHints.ts ui/touchControls.ts
  storage/saveState.ts     // repository: load/save/reset/validate
  data/levels.json profile.json
  style/retro.css          // pixel font, full-viewport layout, keyboard hints, touch d-pad
```

### Algorithms

- **Gravity settle:** each tick, scan the grid bottom-up; for every boulder whose
  lower cell is Empty, mark it falling; apply one-cell fall, then check player
  overlap for kills. Falling continues across ticks until supported.
- **Door evaluation:** after collection changes `red`, set
  `doorOpen = red >= level.required` and swap `DoorClosed`/`DoorOpen` tiles.
- **Level completion:** on player entering an open door tile, emit completion with
  the score record, then `recordCompletion` persists unlock + best score + history.
- **Rendering:** one full-viewport canvas; `drawImage` from a sprite cache keyed by
  `Tile` and world palette variant; `image-rendering: pixelated` on the canvas
  element; camera clamped to grid bounds and following the player during level play.
  Outside level play, the background map scrolls slowly at a reduced opacity/blur
  behind UI overlays.
- **Responsive scaling:** tile size is computed at startup and on resize as
  `Math.floor(Math.min(viewportW, viewportH * aspectRatio) / gridCols)`, keeping
  pixels sharp. The HUD and touch controls are DOM elements positioned over the
  canvas with CSS, so they reflow without canvas redraws.
- **Keyboard hints (desktop):** a fixed bottom bar renders `←↑↓→` / `WASD` key
  badges and `Space` / `Enter` for action, styled as small retro tile labels.
  Rendered in DOM, hidden via CSS media query when a touch device is detected.
- **Touch controls (mobile):** a DOM overlay fixed to the bottom of the viewport
  renders a d-pad cross (four arrow sectors) and an action button, sized ≥ 44px
  per target. Touch events are translated to the same direction/intent objects as
  keyboard events by the Input Mapper. Hidden on devices without touch.
- **Input:** keydown/touch events normalized to intent objects queued per frame;
  the engine consumes at most one movement per fixed update step (150ms) to preserve
  the deliberate, tile-by-tile original feel.

## Error Handling

- `localStorage` unavailable (private mode/quota): repository falls back to an
  in-memory state for the session; a one-time toast states progress will not persist.
- Corrupt JSON in storage: discard, log, return defaults; never crash boot.
- Missing/invalid entries in `levels.json` or `profile.json`: level loader validates
  shape at startup; invalid levels are skipped with a console warning; a missing
  mapped entry renders as "content coming soon" rather than breaking the world map.
- Unknown level id referenced by persisted state (content changed): ignored safely;
  orphan score records are dropped on load.

## Testing Strategy

- **Unit tests (Vitest)** for input mapping, score formula, level loader validation.
- **Property-based tests (fast-check, 100+ iterations)** for the properties listed
  below, targeting the pure `TileEngine` and `SaveStateRepository` (storage backed by
  an injectable store so tests never touch real localStorage).
- **Example tests** for scene wiring: start menu offers both choices; mining animation
  reaches done and invokes its callback; profile overlay renders unlocked entries and
  locked placeholders; reset restores defaults.
- **Smoke tests** render representative scenes (title, menu, one level per world)
  through the renderer with a headless canvas stub, asserting no thrown errors and
  expected draw-call counts.
- **Manual visual review** checklist: full-viewport fill on desktop and mobile, no
  phone bezel visible, pixel scaling sharpness, keyboard hint bar in theme on
  desktop, touch d-pad usable on a real phone, background map scroll/blur on
  non-play screens, animation timing.

## Correctness Properties

### Property 1: Settled grids have no unsupported boulders

For any generated level grid and any sequence of player move requests, after
`TileEngine.tick()` reaches a settled state, no boulder sits above an Empty cell, and
the grid shape (walls/dirt distribution) only changes through legal dig/push rules.
**Validates: Requirements 2.1, 2.2**

### Property 2: Falling boulders kill; pushes respect occupancy

For generated adjacent-tile configurations, a boulder falling into the player's cell
transitions status to `dead` with one heart consumed; a push into an occupied or wall
cell leaves the grid unchanged. **Validates: Requirements 2.2**

### Property 3: Door state is a pure function of collection

For any reachable engine state, `doorOpen` equals `red >= level.required`, and touching
a closed door never completes the level while touching an open door always does.
**Validates: Requirements 3.1, 3.3**

### Property 4: Completion unlocks exactly the mapped entry and unlocks never regress

Applying `recordCompletion(levelId, rec, entryId)` adds `entryId` to
`unlockedEntries` (idempotently), changes no other entry ids, and the unlocked set
never shrinks across any sequence of completions. **Validates: Requirements 3.2**

### Property 5: SaveState round trip and monotone history

For any generated `SaveState`, `load(save(s))` equals `s` (serialization round trip);
`scoreHistory` length never exceeds 50 and is newest-last; `bestScores[levelId]`
never decreases for a given level. **Validates: Requirements 4.1**

### Property 6: Loading garbage storage yields a valid default state

For arbitrary strings (and absence) injected as the backing store value, `load()`
returns a valid `SaveState` equal to defaults without throwing, and orphan records
for unknown level ids are dropped. **Validates: Requirements 4.3, 4.5**

### Property 7: Browsing the profile never mutates persistence

For any sequence of See Details navigations, the serialized SaveState is byte-stable
(unlocks and history unchanged). **Validates: Requirements 1.3**

## Requirement Coverage

- Start screen choices, mining animation, section tiles, locked placeholders, side-effect-free browsing: Requirements 1.1, 1.2, 1.3, 1.4 (covered by Scene Manager, Mining Animation Controller, DOM UI Layer).
- Engine rules (dig, push, gravity, kills, hazards, heart loss and restart): Requirements 2.1, 2.2, 2.3, 2.4, 2.5 (covered by Tile Engine).
- Door purity, completion scoring, unlock mapping, closed-door behavior: Requirements 3.1, 3.2, 3.3 (covered by Tile Engine and SaveState Repository).
- Persistence, reset, corrupt storage, unavailable storage, orphan records: Requirements 4.1, 4.2, 4.3, 4.4, 4.5 (covered by SaveState Repository and Error Handling).
- Retro rendering, input mapping, world/section mapping, invalid content placeholders: Requirements 5.1, 5.2, 5.3, 5.4 (covered by Renderer, Input Mapper, level loader, content mapping tables).
- Static deployment with no server runtime: Requirement 6.1 (covered by the Vite + TypeScript build pipeline and Netlify static output).
