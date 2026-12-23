---
name: authoring-streets
description: Create or change a Bad Street level, checkpoint script, enemy wave, camera hold, restart, route or transition. Use for drawing reusable scenery blocks and stitching them into a consistent scrolling panorama. For the actors themselves use authoring-units.
---

# Author a street

Work from the repository root. Start with [street one](../../../src/streets/street-one.ts) or [a street with a custom cast](../../../examples/lurker/street.ts). Keep the definition in one file. The game schedules turns and progression. The playfield runs the script and resolves arrivals and combat. Put actor behavior in [the unit](../authoring-units/SKILL.md).

## The street language

Use [the typed street engine](../../../src/streets/engine/index.ts). This example uses the imports from street one. The second stretch begins as soon as the guard fight ends. Restarting there uses the later opening and shorter clock.

```ts
export const guardStreet = street({
  units: [thug],
  timeLimitSeconds: 160,
  enemyReach: 54,
  attacks: { up: punchCombo, forward: headbutt, back: spinKick },
  panorama: panorama('guard-street', pizzaShop, fireEscape, clothesline, brownstones, toZoo),
  marks: [
    { id: 'guard', percent: 68.97 },
    { id: 'patrol', percent: 77.59 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'Lookout', fromRight);
        yield* scene.arriveAt('guard');
        yield* scene.focus('Doorway', function* (fight) {
          const guard = yield* fight.spawn(thug, 'Guard', rushFromRight);
          yield fight.defeated(guard);
        });
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield scene.waitPast('patrol');
        yield* scene.spawn(thug, 'Returning patrol', patrolFromLeft);
      },
    },
  ],
});
```

- List each enemy definition once in `units`. Pass it directly to `spawn`. The player enters automatically. Choose a declared entrance, specifying the side for a two-sided cast. Labels identify requests in diagnostics. [Attack bindings and checkpoint fields](../../../docs/authoring-streets.md#the-street) belong to the street.
- `yield* scene.spawn(...)`, `yield* scene.arriveAt(...)` and `yield* scene.focus(...)` delegate to sequences. A focus holds scrolling until its body returns. Waiting for a future camera mark inside it can stall play.
- `yield scene.waitPast(mark)` waits for the camera to pass a mark. `arriveAt(mark)` also requests timeouts for the preceding wave. Call `scene.triggerEnemyTimeouts()` directly for an immediate request. `yield scene.defeated(handle)` waits for every enemy from the matching entrance to leave.
- Repeat a wave with `do { … } while (yield scene.repeatThrough(mark))` or `repeatWhileEnemiesRemain`. A blocked arrival can wait in a normal wave and be skipped on a repeat. Check [the scene calls and capacity rules](../../../docs/authoring-streets.md#the-scene). Leave admission and retries to the playfield. The game advances time.
- Returning from a stretch earns the next checkpoint. `at` sets the restart view and `gate` sets the end boundary. Use named marks and percentages of the assembled length. The last stretch must return, the gate must be reached and all enemies must leave.

## Build the view from blocks

Pick a recognizable landmark per section. Follow [street art direction](../../../docs/art-direction.md#fourteen-bad-neighborhoods) and [the block catalogue](../../../assets/graphics/panoramas/README.md#paint-a-section). Reuse blocks across streets. For new shipped art, start from a compatible section and preserve the first two and last two pixel columns on every row. Align the pipe, sidewalk, curb, perspective and lighting. Keep litter out of the fighters' silhouettes.

Use opaque indexed PNGs 200 pixels high and a multiple of eight pixels wide. Paint the entire height. The HUD covers rows 0–31 at rest. A jump and a shake together expose rows 12–31, so continue the skyline above the panel edge and inspect every join with the camera raised. Preserve width for repaints. Import each block and pass it in left-to-right order to `panorama(name, ...sections)` at definition time. Give the composite a unique name. After changing length, recheck every mark, restart, time limit and gate. Choose the exit sign from the [actual route](../../../src/streets/shipped-streets.ts), including early gates. See [assembling a picture](../../../docs/authoring-streets.md#the-picture).

## Check the result

Run `npm run build` and the [wave check](../../../docs/authoring-streets.md#the-scene). Start from each checkpoint with [startStreet](../../../tests/adapters/play-stage.mjs). Verify the first wave, focus release, repeated arrivals, restart penalty and clear. Check scrolling across every join and the view at each gate. Use the [street test recipes](../../../docs/authoring-streets.md#testing-it) and [project checks](../../../AGENTS.md#verification).

```sh
node --test tests/artwork-check.test.mjs tests/gameplay/streets.test.mjs tests/streets.test.mjs tests/streets-game.test.mjs tests/street-pictures.test.mjs tests/street-lengths.test.mjs tests/street-configuration.test.mjs
```

For a shipped street add one [itinerary](../../../docs/verifying-gameplay.md#streets) per stretch. Exercise every restart and the exit with [verifying-gameplay](../verifying-gameplay/SKILL.md).
