# Implementation Plan

## Overview

Implementation of the Diamond Rush Personal Site per the approved design and
requirements: a Vite + TypeScript static single-page app, retro pixel canvas
presentation, Boulder Dash-style tile engine, mining-animation menus, profile
unlocks, and localStorage persistence, deployed as static assets to Netlify.

## Tasks

- [x] 1.1 Scaffold the Vite + TypeScript project with `netlify.toml`, strict TS
  config, Vitest and fast-check dev dependencies, and verify `vite build` emits
  static `dist/` assets. _Requirements: 6.1_
- [x] 1.2 Implement the full-viewport canvas layout: 100 vw × 100 vh, no bezel,
  `image-rendering: pixelated`, responsive tile-size calculation on resize, retro
  pixel font, and `style/retro.css` base chrome. _Requirements: 5.1_
- [x] 1.3 Implement the background map scroll/blur layer: slow auto-scroll of the
  tile map at reduced opacity behind non-play screens; full sharp render during
  active level play. _Requirements: 5.2_
- [x] 1.4 Implement the keyboard-hint bar (desktop) and touch d-pad + action button
  overlay (mobile), both fixed at the viewport bottom, shown/hidden via CSS media
  query and touch-capability detection. _Requirements: 5.3_
- [x] 2.1 Implement engine types (`Tile`, `LevelDef`, `EngineState`) and the level
  loader with JSON shape validation that skips invalid levels with a warning.
  _Requirements: 5.6_
- [x] 2.2 Implement `TileEngine.requestMove` covering digging dirt and boulder
  push/occupancy-block rules. _Requirements: 2.1, 2.2_
- [x] 2.3 Implement the gravity settle tick, falling-boulder and spike kills, heart
  loss, checkpoint respawn, and zero-heart level restart. _Requirements: 2.3, 2.4,
  2.5_
- [x] 2.4 Implement diamond collection, exit door open/close evaluation, closed-door
  blocking, level completion, and the score formula. _Requirements: 3.1, 3.2, 3.3_
- [x] 3.1 Implement the `SaveStateRepository` with an injectable backing store,
  versioned key serialization, and restore-on-load. _Requirements: 4.1_
- [x] 3.2 Implement reset-to-defaults, corrupt/missing storage fallback, unavailable
  storage in-memory fallback with one-time toast, and orphan record dropping.
  _Requirements: 4.2, 4.3, 4.4, 4.5_
- [x] 4.1 Implement the `SceneManager` with scene stack, update/render loop, and
  title scene handing off to the start menu. _Requirements: 1.1_
- [x] 4.2 Implement the start menu with the two mineable tiles (Play, See Details)
  and the section tile grid for See Details. _Requirements: 1.1, 5.5_
- [x] 4.3 Implement the mining animation controller (strike, cracks, burst, done
  callback within one second, 2px screen shake) and wire it to all tile selections.
  _Requirements: 1.2_
- [x] 4.4 Implement the profile overlay rendering unlocked entries in full and locked
  entries as cracked placeholders naming their unlocking world/level, verified not to
  persist any state changes. _Requirements: 1.3, 1.4_
- [x] 4.5 Implement the world map scene (three themed worlds), level scene with HUD
  (hearts, diamond counters), completion hand-off to unlock/score recording, and the
  Reset Progress menu action. _Requirements: 5.5, 3.2, 4.2_
- [x] 4.6 Implement the input mapper for arrows/WASD and touch d-pad, queueing
  one-cell movement intents at the designed cadence. _Requirements: 5.4_
- [ ] 5.1 Property test: settled grids contain no unsupported boulders and grid shape
  changes only through legal dig/push rules. _Requirements: 2.1, 2.2_
- [ ] 5.2 Property test: falling boulders kill the explorer and pushes into occupied
  or wall cells leave the grid unchanged. _Requirements: 2.2_
- [ ] 5.3 Property test: door openness equals `red >= required`, closed doors block
  completion, open doors complete. _Requirements: 3.1, 3.3_
- [ ] 5.4 Property test: completion unlocks exactly the mapped entry idempotently and
  the unlock set never shrinks across completion sequences. _Requirements: 3.2_
- [ ] 5.5 Property test: SaveState serialization round trip, history cap at 50,
  newest-last ordering, and per-level best scores never decrease. _Requirements: 4.1_
- [ ] 5.6 Property test: loading arbitrary garbage or absent backing-store values
  yields valid default state, and orphan level-id records are dropped.
  _Requirements: 4.3, 4.5_
- [ ] 5.7 Property test: any sequence of See Details navigations leaves the
  serialized SaveState unchanged. _Requirements: 1.3_
- [ ] 5.8 Example tests: start menu offers both choices; mining animation reaches
  done and invokes its callback; reset restores defaults; profile overlay shows locked
  placeholders for invalid/missing entries; zero-heart restart records no score.
  _Requirements: 1.1, 1.2, 1.4, 2.5, 4.2, 5.4_
- [ ] 5.9 Smoke tests rendering title, start menu, and one level per world through a
  headless canvas stub, asserting expected draw calls and no thrown errors.
  _Requirements: 5.1_
- [x] 6.1 Author `data/levels.json` covering Angkor, Bavaria, and Tibet with stable
  level ids and required-diamond counts, and `data/profile.json` with owner entries
  (placeholder content marked for owner replacement). _Requirements: 5.5_
- [ ] 6.2 Author original/CC0 pixel-art tilesets per world palette plus the explorer,
  diamond, boulder, door, checkpoint, spike, chest, and crack/shard sprites.
  _Requirements: 5.1_
- [ ] 6.3 Configure Netlify static publish of `dist/`, run a full production build
  plus the test suite, and verify deploy preview serves menu, levels, profile
  sections, and persistence behavior. _Requirements: 6.1_
- [ ]* 6.4 Add snake and spider enemy patrol behavior with per-world hazard skins.
  _Requirements: 2.4_
- [ ]* 6.5 Add short chiptune SFX for mining strikes, diamond pickup, door open, and
  level completion. _Requirements: 1.2_

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": [
        "1.1",
        "1.2",
        "1.3",
        "1.4"
      ]
    },
    {
      "id": 1,
      "tasks": [
        "2.1",
        "3.1",
        "6.1"
      ]
    },
    {
      "id": 2,
      "tasks": [
        "2.2",
        "2.3",
        "2.4",
        "3.2",
        "6.2"
      ]
    },
    {
      "id": 3,
      "tasks": [
        "4.1",
        "4.2",
        "4.3",
        "4.4",
        "4.5",
        "4.6"
      ]
    },
    {
      "id": 4,
      "tasks": [
        "5.1",
        "5.2",
        "5.3",
        "5.4",
        "5.5",
        "5.6",
        "5.7",
        "5.8",
        "5.9"
      ]
    },
    {
      "id": 5,
      "tasks": [
        "6.3"
      ]
    },
    {
      "id": 6,
      "tasks": [
        "6.4",
        "6.5"
      ]
    }
  ]
}
```

## Notes

- Tasks marked * are optional stretch goals (enemies, SFX) and can be deferred after the core site is live.
- All profile content in data/profile.json and level layouts in data/levels.json use placeholder values; the owner replaces them before publishing.
- Explorer sprites, tileset, and crack/shard artwork (task 6.2) must be original or CC0 licensed; no Gameloft assets may be shipped.
- The canvas fills 100vw x 100vh with no phone bezel; tile size is computed dynamically from viewport dimensions on load and resize.
- localStorage key is diamond-rush-site/save-state-v1; bump the suffix when the SaveState schema changes in a breaking way.
