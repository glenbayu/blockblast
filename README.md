# Block Blast

A responsive, tactile 8x8 block puzzle web game featuring **Classic Endless** mode and an **8-Stage Adventure** mode with gem-clearing objectives, smart solvable piece waves, combo streaks, procedural Web Audio sound effects, and Canvas particle bursts.

## Features

- **Classic Endless Mode**: Score points by placing polyominoes and clearing full horizontal rows or vertical columns. Includes persistent Best Score tracking via `localStorage`.
- **8-Stage Adventure Mode**: Handcrafted starting boards with diamond-marked gem targets across 8 stages (*Crossroads* through *Grand Finale*).
- **Smart Solvable Tray Generator**: Each wave of 3 blocks checks multi-step playability on the current board to avoid unfair deadlocks on open boards.
- **Opening Clear-Table Assist & 4-Tier Progressive Difficulty**: Early waves (`Starter`, `< 400` pts) deal easy pieces tuned for full-line and All Clear table sweeps, then scale through `Rising` (`400`), `Challenging` (`1,200`), and `Master` (`2,500`).
- **Combo & All-Clear System**: Chain clears within a 3-placement grace window to escalate your combo multiplier, or clear the entire 8x8 board for a `+300` All Clear bonus.
- **Tactile Visuals & Effects**: 3D beveled jewel tiles, live ghost placement preview with impending line-clear highlights, HTML5 Canvas shatter shards, subtle multi-line shake, and Dark Slate / Warm Birch Light themes.
- **Procedural Audio**: Zero-asset Web Audio API synthesizer with pentatonic combo pitch progression and mute toggle.
- **Play Anywhere Controls**:
  - **Pointer / Touch Drag-and-Drop**: Touch drags lift the piece 72px above your finger so you can always see the target cells.
  - **Tap / Click**: Select a tray piece, then click or tap a board cell.
  - **Keyboard**: `1`/`2`/`3` select piece, `Arrow Keys` or `WASD` move cursor, `Enter`/`Space` place, `Escape` cancel, `M` mute, `R` restart.

## Tech Stack

- **Vite 6 + React 19 + TypeScript**: Fast static bundle with zero server overhead, ideal for a 100% client-side 60fps puzzle game and trivial to deploy to GitHub Pages, Vercel, or Netlify.
- **Tailwind CSS v4 + CSS Custom Properties**: Clean theme tokens for Dark/Light modes and tactile tile styling.
- **HTML5 Canvas + Web Audio API**: Smooth particle bursts and zero-dependency synthesized SFX.
- **Vitest**: Fast unit tests for core placement, line-clear, combo, and solvability logic.

## Quick Start

```bash
npm install
npm run dev
```

### Scripts

- `npm run dev` - Start local Vite development server
- `npm run test` - Run Vitest unit tests for the core game engine
- `npm run typecheck` - Run strict TypeScript typechecking (`tsc --noEmit`)
- `npm run build` - Typecheck and build production static assets into `dist/`
- `npm run preview` - Preview the production build locally

## Project Structure

```text
src/
  audio/
    soundEngine.ts       # Web Audio API procedural sound effects
  components/
    BlockTile.tsx        # 3D beveled tile + gem facet + ghost renderer
    DragOverlay.tsx      # 1:1 scale floating drag piece with touch offset
    FloatingCallouts.tsx # Score, combo, and all-clear callouts
    FxCanvas.tsx         # DPI-scaled Canvas particle & line-sweep overlay
    GameBoard.tsx        # 8x8 interactive puzzle grid
    GameModals.tsx       # Game Over, Stage Clear, Stage Picker, Help, Restart
    HeaderBar.tsx        # Mode switcher, audio/theme toggles, help, restart
    PieceTray.tsx        # 3-piece hand tray with fit indicators
    ScoreHud.tsx         # Score, Best, Combo streak pips, Adventure progress
  engine/
    gameEngine.ts        # Pure 8x8 board logic, scoring, combos, smart tray
    levels.ts            # 8 Adventure mode stage definitions
    pieces.ts            # 27 weighted polyomino shapes and color tokens
    storage.ts           # Safe localStorage state & preferences persistence
    types.ts             # Shared TypeScript interfaces
    __tests__/
      gameEngine.test.ts # Engine unit tests
  App.tsx                # Unified pointer/keyboard controller & state orchestration
  index.css              # Design tokens, tile bevels, animations, reduced motion
  main.tsx               # React root entry
```
