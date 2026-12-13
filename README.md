# BADSTR

Bad Street Brawler reconstructed from its original DOS executable in TypeScript, using the recovered game rules, artwork and soundtrack.

```sh
npm ci
npm start
```

Open http://127.0.0.1:8088, choose CGA or EGA and click **Play**. Use the arrow keys to move. Combine a direction with Enter or Numpad 5 to attack.

The broad actor/level/Canvas rewrite has been reverted. The game retains the restored rendering, colour handling, lifecycle and sound scheduling. The rejected rewrite is saved under `.analysis/rollback-2026-10-15/rejected-rewrite` and is outside the application bundle.

All ten stage variants now use [native generator encounter scripts](docs/levels.md), and all 20 actor kinds use [native classes and generator behavior](docs/actors.md). Rendering and audio retain their verified implementations. Further work proceeds [one component at a time](docs/incremental-refactoring.md). Each step must preserve the game's behaviour and pass comparisons before the next component changes.

```sh
npm run verify
```

[BadstrGame](src/game/controller.ts) runs the game. [BrowserGame](src/browser/game.ts) owns the page, keyboard, clock, Canvas and Web Audio. [Component ownership](docs/components.md), [architecture](docs/typescript-architecture.md) and [verification scope](docs/native-translation.md) describe the restored implementation.

All 476 individual BMP assets are bundled with the application. Normal builds do not load the executable or original asset files. The seven originals in `game/` remain unchanged as decompilation evidence; understood game data lives under `src/data/`.
