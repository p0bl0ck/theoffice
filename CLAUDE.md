# Isometric Office Game

## Tech Stack
- **Phaser 3** (^3.90) — game framework
- **TypeScript** — strict mode, `strictPropertyInitialization: false` for Phaser scenes
- **Vite** — bundler (dev server port 8080, terser minification, phaser in manual chunk)

## Commands
- `npm run dev` — start Vite dev server
- `npm run build` — type-check + production build to `dist/`
- `npm run preview` — preview production build
- `npx tsc --noEmit` — type-check only

## Architecture
- `src/main.ts` — DOM bootstrap, calls `StartGame()`
- `src/game/GameConfig.ts` — Phaser config (1280x720, pixelArt, Scale.FIT)
- `src/game/constants.ts` — tile sizes, map dims, colors, tile indices
- `src/game/utils/TileTextureGenerator.ts` — procedural isometric tile & character textures
- `src/game/scenes/BootScene.ts` — texture generation, transitions to OfficeScene
- `src/game/scenes/OfficeScene.ts` — isometric tilemap, camera controls, click-to-move
- `src/game/entities/Character.ts` — tween-based movement, Y-depth sorting

## Key Patterns
- **No external art assets** — all textures generated procedurally via `Graphics.generateTexture()`
- **Native isometric tilemaps** — `Phaser.Tilemaps.Orientation.ISOMETRIC` with `MapData`, no plugins
- **64x32 tile size** (standard 2:1 isometric ratio), 20x20 map
- **Tween movement** instead of physics — simpler for isometric games
- **Depth sorting** by Y position for correct isometric draw order
