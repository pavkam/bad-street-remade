# Bad Street Brawler

A TypeScript reconstruction of the DOS game. All ten stage variants, the twenty actor kinds and both original graphics profiles run in the browser. The application bundles 476 individual BMPs. Canvas presents the frames, Web Audio plays the soundtrack and impact sounds, and the browser supplies the clock and randomness.

## Play

Use Node.js 22.18 or later in the 22.x series.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:8088), choose CGA or EGA and click **Play**. Move with the arrow keys. Combine a direction with Enter or Numpad 5 to attack. F1 toggles sound and F2 toggles music.

## Check a change

The verification suite also needs Python 3 with `venv` and `pip`. Its first run installs pinned dependencies and rebuilds an isolated instruction reference from the preserved executable.

```sh
npm run verify
npm run test:original
```

`verify` checks types, lint, formatting, gameplay comparisons and the routine catalogue. `test:original` independently checks the test oracle against the original x86 instructions. Gameplay comparisons use controlled input, time and randomness. They check complete frames, lifecycle, actor state and timed sound requests for the scenarios they exercise. The supported platform and timing differences are recorded in the [browser profile](docs/platform-profiles.md).

To drive the shipped page through a Stage 1 fight, exit and restart in Chromium, run the [browser replays](tests/browser-e2e/README.md).

```sh
npx playwright install chromium --only-shell
npm run test:e2e:browser
```

## Source and evidence

[BrowserGame](src/game.ts) owns the page and browser services. [BadstrGame](src/game/controller.ts) runs the session. [Level definitions](docs/levels.md) own encounters and progression, and [actor classes](docs/actors.md) own behavior. The seven original files in `game/` are offline verification inputs. The [research index](docs/README.md) maps the original routines to their implementations and explains how to reproduce the evidence.
