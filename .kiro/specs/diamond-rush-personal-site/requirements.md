# Requirements Document

## Introduction

The Diamond Rush Personal Site is a single-page creative portfolio for its owner,
styled after Gameloft's 2006 Java ME game Diamond Rush. Visitors either browse the
owner's profile directly or play Boulder Dash-style levels that reveal the same
profile entries as rewards, with per-browser score history. The site is a static
Vite + TypeScript build deployed on Netlify, and all visitor progress is stored in
`localStorage`. This document states the required observable behavior; the technical
shape is defined in the approved design document.

## Glossary

- **Personal Site** — the Diamond Rush-styled single-page web application this
  document specifies.
- **Explorer** — the player character moving through level grids.
- **Play** — the start menu choice that enters the world map and level gameplay.
- **See Details** — the start menu choice that opens the profile sections directly.
- **Mining Animation** — the shared tile-opening animation: pickaxe strike, crack
  overlay stages, shard burst, tile removal.
- **Tile** — one cell of a level grid (dirt, wall, boulder, red diamond, purple
  diamond, chest, door, checkpoint, spikes, empty).
- **Level** — one grid room with metadata including required red diamonds and the
  profile entry it unlocks.
- **World** — a themed group of levels; Angkor, Bavaria, and Tibet each map to one
  profile section.
- **Profile Section** — About + Contact, Projects, or Experience + Achievements.
- **Profile Entry** — one unit of profile content (identity card, social link,
  project, job, achievement) identified by a stable id.
- **Unlock State** — the set of profile entry ids revealed through play.
- **Score Record** — data for one completed level: diamonds, deaths, seconds,
  computed score, completion timestamp.
- **SaveState** — the persisted blob: unlock state, per-level best scores, and score
  history capped at 50 records.
- **Checkpoint** — the tile where the explorer respawns after losing a heart.
- **Hearts** — remaining lives for the current level attempt.
- **Exit Door** — the level-completion tile, closed until enough red diamonds are
  collected.
- **Retro Rendering** — fixed logical-resolution canvas upscaled with nearest-neighbor
  pixel rendering inside a feature-phone bezel.
- **Visitor** — any person browsing the Personal Site.

## Requirements

### Requirement 1: Start Menu, Sections, and Mining Animation

**User Story:** As a visitor, I want a Diamond Rush-styled start menu with Play and
See Details choices, so that I can either browse the owner's profile immediately or
gamify discovering it, with satisfying mining-style feedback whenever I open
anything.

#### Acceptance Criteria

1.1 WHEN the Personal Site finishes loading, THE Personal Site SHALL display a start
menu offering exactly two choices, Play and See Details, styled as Diamond Rush
level-entrance tiles.

1.2 WHEN the visitor selects any option tile or section tile, THE Personal Site SHALL
play the Mining Animation and open the selected content only after the animation
completes, within one second of selection.

1.3 WHILE the visitor browses profile sections through See Details, THE Personal Site
SHALL leave the persisted SaveState unchanged.

1.4 WHEN the visitor opens a profile section, THE Personal Site SHALL render unlocked
profile entries as full content and locked entries as cracked placeholder tiles that
name the world and level which unlock them.

### Requirement 2: Tile Engine Rules

**User Story:** As a player, I want Boulder Dash-style level mechanics that behave
predictably, so that solving a level feels fair and every death is earned.

#### Acceptance Criteria

2.1 WHEN the explorer moves into a dirt tile, THE Personal Site SHALL remove the dirt
tile and move the explorer into that cell.

2.2 WHEN the explorer pushes toward a boulder whose far cell is empty, THE Personal
Site SHALL move the boulder one cell in the push direction; WHERE the far cell is
occupied or a wall, THE Personal Site SHALL block the move and leave the grid
unchanged.

2.3 WHEN the tile below a boulder becomes empty, THE Personal Site SHALL apply
gravity so that the boulder falls until it is supported.

2.4 WHEN a falling boulder enters the explorer's cell, or the explorer enters a spike
tile, THE Personal Site SHALL consume one heart and respawn the explorer at the
level's Checkpoint.

2.5 WHILE the explorer has zero hearts remaining, THE Personal Site SHALL restart the
current level and SHALL NOT record a score record for that attempt.

### Requirement 3: Diamonds, Doors, and Unlocks

**User Story:** As a player, I want red diamonds to gate the exit door and level
completion to reveal profile content, so that each solved level pays out a concrete
piece of the owner's story.

#### Acceptance Criteria

3.1 WHILE the count of collected red diamonds is below the level's required count,
THE Personal Site SHALL keep the Exit Door closed; WHEN the collected count reaches
the required count, THE Personal Site SHALL open the Exit Door, and door state SHALL
depend only on collected-versus-required counts.

3.2 WHEN the explorer enters an open Exit Door tile, THE Personal Site SHALL complete
the level, compute the score according to the designed formula, update the best
score and score history, and unlock exactly the profile entry mapped to that level,
idempotently and without changing any other entry's lock state.

3.3 WHEN the explorer enters a closed Exit Door tile, THE Personal Site SHALL treat
the tile as a wall and SHALL NOT complete the level.

### Requirement 4: Persistence and Score History

**User Story:** As a returning visitor, I want my unlock progress, best scores, and
score history preserved on my device, so that my relationship with the site persists
between visits without any account.

#### Acceptance Criteria

4.1 THE Personal Site SHALL persist the SaveState, comprising unlock state,
per-level best scores, and a newest-last score history capped at 50 records, under a
versioned localStorage key, and SHALL restore an equivalent state on reload.

4.2 WHEN the visitor activates the Reset Progress action, THE Personal Site SHALL
clear the stored SaveState and continue with default state.

4.3 IF the stored SaveState is missing, unreadable, or corrupt, THEN THE Personal
Site SHALL fall back to default state without interrupting site operation.

4.4 WHERE localStorage is unavailable, THE Personal Site SHALL operate with an
in-memory SaveState for the session and notify the visitor once that progress will
not persist.

4.5 WHEN a persisted record references a level id that no longer exists, THE
Personal Site SHALL discard that record during load without affecting other records.

### Requirement 5: Presentation and Input

**User Story:** As a visitor on any device, I want the era-authentic look and full-screen
game world with clear controls, so that the site feels like the original game on a
big screen and is equally usable on mobile without any phone frame.

#### Acceptance Criteria

5.1 THE Personal Site SHALL render all scenes on a full-viewport canvas (100 vw × 100 vh,
no phone bezel or framed window), using `image-rendering: pixelated`, original or freely
licensed pixel art, and a retro pixel font, without shipping copyrighted Gameloft assets.

5.2 WHEN the Personal Site is at the start menu, world map, or profile overlay, THE Personal
Site SHALL display the tile map scrolling slowly as a background behind the foreground UI
at reduced opacity or with a blur so the game world is visible without obscuring interactive
content.

5.3 ON a device without touch, THE Personal Site SHALL display an in-theme keyboard-hint bar
fixed at the bottom of the viewport showing the active control keys (arrow keys, WASD, Space
or Enter) styled as retro tile key badges. ON a touch-capable device, THE Personal Site
SHALL hide the keyboard hint bar and render a touch d-pad and action button overlay at the
bottom of the viewport instead, with each touch target at least 44 × 44 CSS pixels.

5.4 WHEN the visitor presses an arrow or WASD key, or taps a touch d-pad direction,
THE Personal Site SHALL translate the input into one-cell explorer movement intents
at the designed cadence.

5.5 THE Personal Site SHALL present three themed worlds, Angkor, Bavaria, and Tibet,
mapping respectively to About + Contact, Projects, and Experience + Achievements,
with each level unlocking one profile entry.

5.6 IF a level or profile entry fails validation at load time, THEN THE Personal
Site SHALL skip the invalid item and render a placeholder in its place rather than
failing the world map or section rendering.

### Requirement 6: Static Deployment

**User Story:** As the site owner, I want the site built as static assets deployable
to Netlify, so that publishing is a push away with no server to operate.

#### Acceptance Criteria

6.1 THE Personal Site SHALL build to fully static assets through the Vite +
TypeScript pipeline, requiring no server-side runtime, database, or API to serve any
menu, level, profile section, or persistence behavior.
