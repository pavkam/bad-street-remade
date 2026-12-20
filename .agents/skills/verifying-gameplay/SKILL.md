---
name: verifying-gameplay
description: Verify or diagnose Bad Street play after changing units, animation, attacks, hit reactions, drops, streets, restarts, scrolling or camera shake. Use for focused regression tests, reviewing intentional behavior changes and checking game sessions.
---

# Verify gameplay

Start from the repository root. Read the relevant [rule](../../../docs/gameplay/index.md) and [focused test guide](../../../docs/verifying-gameplay.md). State the behavior expected to change and the neighboring behavior that must stay fixed. Run the smallest relevant test before editing.

```sh
npm run test:gameplay
# After a build, narrow a failure by test name
node --test --test-name-pattern='player walk' tests/gameplay/animations.test.mjs
node --test --test-name-pattern='jumpKick against biker' tests/gameplay/player-attacks.test.mjs
node --test --test-name-pattern='street 9 from checkpoint 1' tests/gameplay/streets.test.mjs
node --test tests/gameplay/camera.test.mjs tests/frame-shake.test.mjs
```

Rebuild after editing shipped code or art. Run build commands serially within one checkout.

## Extend coverage with the change

- For **unit changes**, capture the old move in both directions with [authoring-units](../authoring-units/SKILL.md). Add the new unit's movement, start, duration, seam, travel and drawings in [animations](../../../tests/gameplay/animations.test.mjs). Check contact with the ground, abrupt rises and backward jumps. Inspect the actual drawings around the first difference.
- For **combat changes**, add the target's stance and explicit outcomes in [player attacks](../../../tests/gameplay/player-attacks.test.mjs). Use the actual direction and attack buttons. Check active times, contacts, misses, score, damage and recovery. In [enemy attacks](../../../tests/gameplay/enemy-attacks.test.mjs) drive the real move, observe the original strike result and check the player's reaction. Exercise launches from the owner as well as an isolated projectile.
- For **recovery**, use [reactions](../../../tests/gameplay/reactions.test.mjs) for damage, points, interruption and recovery. Use [departures](../../../tests/gameplay/departures.test.mjs) for timeouts, defeated actors and missed projectiles.
- For **streets**, read the [street language](../authoring-streets/SKILL.md). Derive each wave and gate from the intended encounter. Edit the corresponding stretch in [the itineraries](../../../tests/gameplay/streets.json). Run the capacity cases and check [every restart](../../../tests/streets-game.test.mjs) in the stage loop. Test how scrolling changes when a guard enters or fails to spawn. Use [menu starts](../../../tests/gameplay/menu-streets.test.mjs) for keyboard-only fights through the next street.
- For the **camera**, check [position and shake](../../../tests/gameplay/camera.test.mjs) independently, then play the street and check the frame with the HUD still. Use [authoring-ui](../authoring-ui/SKILL.md) for a presentation change.

Keep test inputs fixed when diagnosing failures. Describe the first changed event, its time or world column and the downstream result. For an intended change, edit only the relevant expected facts and show the before and after evidence. Avoid auto-accepting observed values. Run the focused suite again and follow [project verification](../../../AGENTS.md#verification).
