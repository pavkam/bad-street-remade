# Bad Street project instructions

This is its own game, inspired by Bad Street Brawler for DOS. The [gameplay guide](docs/gameplay/index.md) and the tests define its rules; [the remake and what is checked](docs/evidence/compatibility.md) lists more behavior and the history. Keep those rules unless the task changes them, and update the guide and tests together. The remake has its own art. Follow the [art direction](docs/art-direction.md) and give each character, prop and screen a visual joke while keeping controls, values and gameplay cues legible.

## Change one component at a time

Keep a recoverable Git checkpoint for each accepted change. Reproduce the affected behavior before editing. Use the same input, clock and random choices when comparing results. Check the first changed event and its effects on timing, visible poses, score and sound. Use stand-in pictures for exact rendering assertions and inspect real art in motion. Create a local `test-results` directory for generated evidence when needed.

Preserve update order, facing at refresh, linked follow-ups, suspended generators, mutually exclusive drops, checkpoints, alternating players and sound sequencing. Trace the consumers of a stored value before removing it. A shared or aliased value can affect score, timing or display. When removing a runtime routine, show that no writer selects it and add the revision and evidence to the [removal log](docs/evidence/removed-actor-routines.md).

## Runtime architecture

See the [architecture tour](docs/architecture.md) for the full loop and the [asset guide](assets/README.md) for file formats.

- `src/browser-game.ts` binds page events, Canvas and the monotonic clock. Use native browser services, `Math.random` and Web Audio in production. Inject a deterministic clock, input and random source in tests. Keep `src/testing/` out of the shipped page.
- `game()` owns the session, keyboard, clock, HUD and presentation. Each level loads a fresh playfield for its street. The game decides when to run a turn. Drawing, resizing and waiting on a still screen must never advance a street.
- Each file in `src/streets/` defines one street with `street()`, except for the shipped list and route. Keep its unit declarations, attacks, time limit, panorama, marks, checkpoints and generator scripts together. Use `panorama(name, ...sections)` to assemble reusable blocks. Players store zero-based street indices. The displayed stage advances independently.
- `src/playfield/` drives the script, allocates space, spawns and removes units, resolves combat, moves the camera and draws scenery. Preserve the newest-first order with the player last. Use displayed poses for contact. A normal hit selects the first eligible target. An area hit visits all eligible targets. The camera owns scrolling and shake.
- A unit owns its behavior, poses, reactions, partner links and commands. Keep each enemy, prop or projectile in its own module. A family declares its companions and owns their pictures. The playfield handles placement, hit resolution and launches. Author pose durations in milliseconds and speeds in world units per second. Extra drawings within a pose share its hit geometry. Preserve blank poses and action suspension.
- Put shared dimensions, coordinates and wrapping in `src/geometry.ts`. Horizontal coordinates wrap at 512 world units. Rows and stored anchors wrap at 256. Put design parameters in `src/parameters.ts` and simulation conversions in `src/timing.ts`. Use `worldCoordinate`, `wrapPage` and `wrapStep` for their respective ranges. Keep unit-specific offsets with the unit. Use `panoramaColumns` to preserve street marks when scaling artwork.
- Keep effects in named methods. Generators yield scheduling signals. Preserve same-update continuation, next-update pauses, retries, wave replies, cancellation and resumption. Use meaningful parameters and typed results. Keep DOS storage, registers and hardware simulation out of the runtime.
- Use `keyboard()` for queued presses and held buttons. Keep browser shortcuts in the page and menu commands in the lobby. Test key releases, focus changes and returning from pause.
- Keep imports in `src/rendering/` local to that folder. `Image` holds dimensions and pixels. `Surface.view()` maps and clips a component's coordinates. The HUD and cards use percentages. Scenery and sprites use world units. Keep pixel writes in rendering. The HUD receives values from the game and only draws them. Keep shared HUD types in `src/hud/index.ts` and implementation and PNG imports in `src/hud/hud.ts`.
- Match [panorama edges](assets/graphics/panoramas/README.md) when joining scenery blocks. Decode indexed PNGs at build time. Node and the browser share compiled artwork. Keep font loading on the page and text rendering in `src/rendering/canvas-font.ts`. Check the occupied space of units that can appear together.
- Keep `src/audio/` independent of game rules. Use factories and plain objects. Scores live in `src/sounds/`. Play all parts through one sink with a silent slot for each resting part. See [writing a sound](src/sounds/README.md) for score formats and [music rules](docs/gameplay/music/index.md) for the handoff between effects and music.
- Prefer small factories with private state in closures. Validate public arguments and assert internal invariants. Use braces, explicit TypeScript return types, type-only imports and explanatory comments for exceptional behavior. Keep each exported class in its own matching file.

## Authoring

- Use [authoring-units](.agents/skills/authoring-units/SKILL.md) for unit declarations, moves, reactions, companions and sprite work. [Capture motion](docs/authoring-units.md) before and after an edit. Read the CLI's JSON report, compare both facings and inspect the contact sheets and samples around each suspect transition. Keep generated reviews under `test-results`.
- Use [authoring-streets](.agents/skills/authoring-streets/SKILL.md) for street scripts, encounters, checkpoints, reusable scenery blocks and transitions. Check the joins, entrance limits, restart views and exit for the actual route.
- Use [authoring-ui](.agents/skills/authoring-ui/SKILL.md) for menus, controls, score entry, cards, the HUD and browser input. Check keyboard and pointer behavior together with the displayed pixels.
- Use [authoring-sounds](.agents/skills/authoring-sounds/SKILL.md) for music, effects, instrument settings and the return to music.
- Use [verifying-gameplay](.agents/skills/verifying-gameplay/SKILL.md) for animation, combat, street and camera changes. Add a focused case for each new unit, hit or stretch of street. Keep expectations in terms of intended behavior.

## Verification

Run the smallest affected test before and after the edit. State expected outcomes in terms of visible behavior or a rule. For an intended change, explain the old and new expectations and edit only the relevant cases.

- Run `npm run test:gameplay` for [movement, combat, street and camera checks](docs/verifying-gameplay.md).
- Run `npm run verify` after changes. It builds once and checks TypeScript, examples, lint, formatting and the standard Node suite including gameplay. ESLint and Prettier must report zero problems.
- Run `npm run test:e2e:browser` for browser changes, including input and resource decoding. Install Chromium once with `npx playwright install chromium --only-shell`. Inspect the affected screens.
- Run `npm run check:tools` for edits to tools or adapters. Run build commands serially within a checkout because they replace `dist/`.

See the [test guide](tests/README.md) for individual commands. The Git tag `dos-verification-v1` preserves the DOS research and original files.
