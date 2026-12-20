---
name: authoring-units
description: Create or change a Bad Street player, enemy, projectile, drop or effect. Use for unit declarations, moves, hits, reactions, sprite drawing, pose alignment and diagnosing animation problems. For encounter order or street scenery use authoring-streets.
---

# Author a unit

Work from the repository root. Start with the closest unit in [the cast](../../../src/units/families.ts). Read [the declaration fields](../../../docs/authoring-enemies.md#the-declaration) for a new actor, [sprite rules](../../../docs/authoring-units.md#draw-the-poses) and [art direction](../../../docs/art-direction.md#the-street-cast) for drawings. Capture an existing move before changing it.

## The unit language

Use the typed [declaration factories](../../../src/units/declaration.ts). Keep a unit's poses, hits, decisions and moves in its own file. This small variant uses the imports and art from [Stomper](../../../examples/stomper/stomper.ts).

```ts
const reach = 60;

export const stomper = enemy({
  name: 'stomper',
  pictures,
  enters: { right: {} },
  attributes: { health: 2, timeoutMilliseconds: 26667 },
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  hits: { stomp: hit(Impact.Combination, { height: 40, near: 10, far: reach, damage: 1 }) },
  unit: ({ poses, hits }) => {
    const stride = [
      step(poses.Stand, { ground: true, milliseconds: 167, unitsPerSecond: 54 }),
      step(poses.Walk, { milliseconds: 167 }),
    ];

    return fighter((base) => {
      const actor = Object.assign(base, {
        *begin(): UnitSequence {
          actor.face('partner');
          actor.react('interruptible', {
            when: () => actor.horizontalPlayerDistance() < reach,
            play: () => actor.stomp(),
          });
          for (;;) {
            yield* actor.presentFrames(stride);
          }
        },
        *stomp(): UnitSequence {
          yield actor.presentFrame(step(poses.Stand, { stop: true, milliseconds: 333 }));
          actor.strike(hits.stomp);
          yield actor.presentFrame(step(poses.Stomp, { milliseconds: 444 }));
          yield actor.refresh();
        },
      });
      return actor;
    });
  },
});
```

- `enemy()` declares edge entrances. `unit()` also supports a fixed start. The `unit` callback binds shared poses and hits once. `fighter((base) => …)` runs per arrival. Put mutable counters there, extend the same base object and close over `actor`. For several entrance behaviors use [Lurker's starts map](../../../examples/lurker/lurker.ts). For player moves follow [the player's order selection](../../../src/units/player.ts).
- `yield actor.presentFrame(step(...))` schedules one pose. `yield* actor.presentFrames(steps)` or `yield* actor.someMove()` delegates to another generator. Speed persists until changed or stopped. Use `shift` for height gained on entry or `ground` for landing. [Move options](../../../docs/authoring-enemies.md#moves) describe the timing.
- Call `face`, `sound`, `strike` and `launch` directly where the effect occurs. `react` tests ordered conditions at pose boundaries. Preserve the first matching response and inherited behavior for other impacts. Use `yield actor.refresh()` to reselect, `yield actor.resume()` to restore an enemy’s suspended action or `yield actor.remove()` to leave. See [reactions](../../../docs/authoring-enemies.md#reacting) and [hits](../../../docs/authoring-enemies.md#hits).
- A weapon that stays attached belongs in the pose. For independent motion use [a companion](../../../docs/authoring-enemies.md#throwing-something), include it in the owner's `companions`, and keep its PNGs beside the owner's. Handle a refused launch. The playfield owns admission, placement and hit resolution. Register a new enemy in the [street](../authoring-streets/SKILL.md) that uses it.
- Name the PNG for `WalkLongStride` `walk-long-stride.png`. A pose may specify `picture`, `anchor`, `hurt` and `frames`. The hurt box receives hits. The `hit()` definition describes outgoing reach, height, damage and impact. Use `frames` for extra drawings within one pose. Use a new pose when gameplay geometry or decisions change. Keep visual adjustments separate from `anchor` and `hurt`.

## Inspect and iterate

Build once with `npm run build`. Rebuild after changing shipped code or artwork. The CLI reloads a trusted local `--family` at each invocation.

```sh
node tools/motion/index.mjs --list --unit player
node tools/motion/index.mjs --unit player --move walk --out test-results/before
node tools/motion/index.mjs --family examples/stomper/stomper.ts --move stomp --at 333 --out test-results/stomp
# After editing and rebuilding the player
node tools/motion/index.mjs --unit player --move walk --compare test-results/before --at 500 --out test-results/after
```

Read the JSON on stdout. Inspect both contact sheets and the samples at the reported peaks. Check the same planted foot, head, silhouette and loop seam. Use `--poses` for an endless patrol or a move that needs a target. See [the capture and comparison workflow](../../../docs/authoring-units.md) for measurements and extraction. Test actual hits, interruptions, launches and sound in play using [the unit tests and examples](../../../docs/authoring-enemies.md#testing). Use [verifying-gameplay](../verifying-gameplay/SKILL.md) to check movement in both facings, every player attack against the new unit, enemy hits and launches. Follow [verification](../../../AGENTS.md#verification) for the changed paths.
