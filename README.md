# Bad Street Brawler

A TypeScript reconstruction of the DOS game Bad Street Brawler. All ten streets run with the original artwork, music, encounters and controls. A Canvas presents the frames and Web Audio plays the tones and impact sounds. The game is checked, frame by frame, against recordings of the original.

## Play

Use Node.js 22.18 or later in the 22.x series.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:8088), choose a graphics mode and click **Play**. Move with the arrows. Combine a direction with Enter or Numpad 5 to attack. F1 toggles sound, F2 toggles music and Ctrl-X ends the game.

## Check it

Run `npm run verify` before every commit. The browser suite needs Chromium once: `npx playwright install chromium --only-shell`.

| Command                    | When                                                     | What it compares                                                                                      | Time        |
| -------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------- |
| `npm run check:rules`      | after every edit of the game                             | every recorded tape, once: state, random requests, clock, speaker and the original's sound, no pixels | 3 s         |
| `npm run verify`           | before every commit                                      | types, lint, format, all tests, and a sample of the pictures (one street, one screen)                 | about 1 min |
| `npm run check:pictures`   | changes of `src/game/rendering`, assets and poses; CI    | every picture of every recording against the original (the same tests with pixels)                    | about 1 min |
| `npm run test:e2e:browser` | changes the browser sees: the page, resources, input     | the shipped page played in Chromium ([the suite](tests/browser-e2e/README.md))                        | about 1 min |
| `npm run check:tools`      | changes of `tools/` or `tests/adapters`                  | the tests of `tools/compare-builds.mjs`                                                               | about 1 min |
| `npm run verify:reference` | the recordings or the original evidence; behind the lock | the original itself, re-recorded, and the candidate against it (`verify:candidate` is a part of it)   | 20 minutes  |

GitHub Actions runs `verify`, `check:pictures` and the Chromium suite on every push and pull request, and the reference run when the recordings or their tools change, once a week, and by hand ([`original.yml`](.github/workflows/original.yml)).

## Where to go next

- **Change or add content** (a picture, a sound, a street, an enemy): [docs/README.md](docs/README.md) gives the reading order; [assets/README.md](assets/README.md) says where each file lives and how to add one.
- **Find your way in `src/`**: [the architecture tour](docs/architecture.md).
- **The scripts in `tools/`**: [tools/README.md](tools/README.md), including the comparison against the original and between two builds.
- **What is verified against the original, and how**: [compatibility](docs/evidence/compatibility.md) and the [coverage matrix](docs/evidence/replay-coverage-matrix.md). The original files, its research and the extraction tools are in the Git tag [`dos-verification-v1`](https://github.com/pavkam/bad-street-remade/tree/dos-verification-v1).
