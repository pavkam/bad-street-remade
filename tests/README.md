# Tests

Run commands from the repository root. Start with `npm ci`. Each suite builds the game in `dist/`, so finish one command before starting the next.

| Command                    | What it runs                                                                                                                                                                                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run test:gameplay`    | [Focused gameplay checks](../docs/verifying-gameplay.md) and their integration cases                                                                                                                                                                                                            |
| `npm test`                 | All top-level Node tests and [gameplay](gameplay/)                                                                                                                                                                                                                                              |
| `npm run verify`           | The same tests, TypeScript for the game and examples, ESLint and Prettier                                                                                                                                                                                                                       |
| `npm run test:e2e:browser` | [Playwright in Chromium](browser-e2e/README.md), including Canvas, audio, input and Punch Lab                                                                                                                                                                                                   |
| `npm run check:tools`      | The [Motion Studio](tools/motion.test.mjs), the [recordings](tools/bake.test.mjs) and the drawings: [planted feet](tools/planted-feet.test.mjs), [standing poses](tools/standing-drawings.test.mjs), [walks](tools/walk-drawings.test.mjs) and [the Thug's knife](tools/thug-drawings.test.mjs) |

## Run one case

After a build, pass file names and an optional name filter to Node. Rebuild whenever the source or assets change.

```sh
npm run build
node --test --test-name-pattern='jumpKick against biker' tests/gameplay/player-attacks.test.mjs
node --test tests/gameplay/camera.test.mjs tests/frame-shake.test.mjs
node --test tests/menu.test.mjs tests/name-entry.test.mjs tests/session-lifecycle.test.mjs
```

## Choose the smallest useful test

- Use [a cast or a single street](adapters/play-stage.mjs) for movement, contacts, reaction timing and encounter logic. The [gameplay guide](../docs/verifying-gameplay.md) explains the expectations.
- Use [a bounded game session](adapters/street-game-fixture.mjs) to test a change across screens. Examples include [entering initials](name-entry.test.mjs), [menu-to-street play](gameplay/menu-streets.test.mjs) and [all checkpoint restarts](streets-game.test.mjs).
- Use [stand-in art](adapters/stand-in-artwork.mjs) for clipping, layering, scrolling and [HUD pixels](hud-visual.test.mjs). Check the shipped art in [Chromium](browser-e2e/README.md). The browser and Node render the current build under matching conditions.
- Use [sound scores](effect-scores.test.mjs), [the sound index](sound-cue-catalog.test.mjs) and [Web Audio](browser-e2e/audio.spec.mjs) for different parts of playback.
- Use [the event list](sound-events.test.mjs) for what each thing that happens asks of the sound, and [the fingerprints](browser-e2e/sound-fingerprints.spec.mjs) for how each cue renders. [The recordings](recordings.test.mjs) must match their scores, which [the baking tool](tools/bake.test.mjs) checks. After an intended change run `npm run sounds:update` and review the changed [fingerprint files](sound-fingerprints/).
- [Small talk](chatter.test.mjs), [the grab and swing](gameplay/swing.test.mjs), [lost teeth](hud-teeth.test.mjs) and [the enemy faces](hud-faces.test.mjs) each have a test file of their own.
- The [fixture tables](fixtures/) cover data such as pose geometry, placement and scoring. Their readers live under [pins](pins/) and [adapters](adapters/). Keep a focused assertion beside each new rule. Change expectations only after explaining the intended difference.

For project-wide checks see [AGENTS.md](../AGENTS.md#verification).
