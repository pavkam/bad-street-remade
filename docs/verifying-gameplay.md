# Verify gameplay

Use `npm run test:gameplay` for the working checks. It builds the game and runs the focused cases together with tests for street capacity, input bindings, attached attacks, animation sampling and the displayed shake. The same cases run in `npm test` and `npm run verify`. The [agent skill](../.agents/skills/verifying-gameplay/SKILL.md) gives the short workflow.

After a build, select the smallest case with Node. The names printed by the test runner are searchable.

```sh
node --test --test-name-pattern='player walk' tests/gameplay/animations.test.mjs
node --test --test-name-pattern='jumpKick against biker' tests/gameplay/player-attacks.test.mjs
node --test --test-name-pattern='gorilla launches' tests/gameplay/enemy-attacks.test.mjs
node --test --test-name-pattern='street 9 from checkpoint 1' tests/gameplay/streets.test.mjs
node --test tests/gameplay/camera.test.mjs tests/frame-shake.test.mjs
```

## Animations

[Movement cases](../tests/gameplay/animations.test.mjs) follow the [motion capture tool](../tools/motion/capture.mjs). Each row specifies the unit, move, duration in milliseconds, distance in world units and drawing changes. The times are the first visible samples, rounded to milliseconds. The optional third field on a drawing is true when it faces against travel. Preserve intentional blank poses. The capture includes the first drawing of the next cycle, so an error at the join is visible.

Both facings are checked. The opaque silhouette catches a planted foot rising, a sudden jump of the body or a backward step even when the filename stays the same. The normal limits are two world units of backward movement or rise between adjacent samples and no change of ground contact. The Gorilla, Bulldog and flying heart have their own vertical motion. These limits flag changes for review. They do not measure the quality of a drawing.

Use [the motion workflow](authoring-units.md) for before and after sheets and exact samples. Check the suspect transition, the following landing and the seam at game size. Keep new art consistent across directions. Flight previews isolate the drawing cycle and speed. Use a real owner launch to verify aim, height, collision and removal.

## Attacks

[Player attacks](../tests/gameplay/player-attacks.test.mjs) use a fresh stage and a real street binding. Hold the target in one named pose until impact, then let its own response play. At 48 world units check every attempt, successful contact, damage, points and retaliation. At 140 check for a clean miss. The player faces right. Every attack is tried against every other shipped unit, including props and normally invisible ones. Black Belt is tested rolling and upright. These are controlled geometry cases. They do not imply that every pairing occurs in the campaign.

The same button press also checks the player's primary pose sequence on contact with a Thug and on a miss. A failed grab returns to stance early. A successful grab can still deal no damage. The time the hit is attempted, the time the target reacts and the time points are awarded can all differ.

[Enemy attacks](../tests/gameplay/enemy-attacks.test.mjs) go the other way. Observe attempts through the real strike function. Check the player's resulting pose and health independently. A combination can land twice before the player finishes a single reaction. For projectiles, run the real owner with fixed random choices and check the arrival, removal and result. For a held follow-up, test interruption and resumption. Use [startCast](../tests/adapters/play-stage.mjs) with the smallest cast that exercises the rule.

[Reaction cases](../tests/gameplay/reactions.test.mjs) isolate a delivered hit. They check recovery time, a key drawing, health and points, including fatal blows, the Bruiser breaking free and a Biker crash. [Interruptions](../tests/unit-transitions.test.mjs) check that a startled Thug resumes the unfinished stride and takes two more before returning to patrol. [Departures](../tests/gameplay/departures.test.mjs) cover knockdown holds, timeouts, missed projectiles, an uncollected heart and the delay before the HUD follows another opponent.

The [grab and swing](../tests/gameplay/swing.test.mjs) has its own cases. What each event asks of the sound is listed in [the sound event test](../tests/sound-events.test.mjs), and speech bubbles are checked in [the small talk test](../tests/chatter.test.mjs).

## Streets

[The itinerary](../tests/gameplay/streets.json) is in the order of `SHIPPED_STREETS`, and so are the street numbers in test names: 11 is Bank Row, 12 the Strip, 13 Bingo Avenue and 14 the Plaza. Each street lists its stretches starting at checkpoint zero. A stretch stores its restart column, seconds left on restart, end gate and the waves before the next checkpoint. Write these facts from the [intended play](gameplay/streets/index.md). A change near the exit belongs in one stretch even though the earlier starts all play through it.

Each line lists events in order up to a wait, a repeated wave, a checkpoint or the end. A checkpoint separates stretches even when the script continues immediately. The [controlled encounter](../tests/gameplay/streets.test.mjs) admits every requested unit. It holds each obstacle for one update, then advances the camera past the mark or clears the requested group. This exercises the repeat and its release with no dependency on fighting speed.

| Event                                            | Meaning                                                                         |
| ------------------------------------------------ | ------------------------------------------------------------------------------- |
| `thug-from-left patrol`                          | Admit that preset with the patrol behavior. An omitted behavior is the default. |
| `pass 80`                                        | Block until the camera goes beyond column 80.                                   |
| `retire all` or `retire bulldog`                 | Request timeouts for everyone or for one preset.                                |
| `encounter-paused`, `clear bruiser`, `scrolling` | Stop the camera, wait for the Bruisers to leave, then allow scrolling.          |
| `repeat until clear gorilla`                     | Admit reinforcements while the Gorilla remains.                                 |
| `repeat until pass 150`                          | Repeat while the camera has yet to cross column 150.                            |
| `checkpoint 1`                                   | Save the second stretch as the next restart.                                    |

Street 9 has a useful ordering case. The second checkpoint fight waits first for the Bruisers and then for the surviving Gorilla. The camera must stay locked for both. Check the [actual capacity and retry cases](../tests/streets.test.mjs) separately, then the [stage loop](../tests/streets-game.test.mjs). For an authored change follow [the street guide](authoring-streets.md).

### What each street test proves

- [Script tests](../tests/gameplay/streets.test.mjs) advance to each mark and control whether a guard is still present. They verify the written sequence of waves, pauses, reinforcements, timeouts and checkpoint awards. The final fight on street one checks that the stage stays active at the gate until the script has finished and the last Thug leaves.
- [Capacity tests](../tests/streets.test.mjs) run each entry with normal placement, forced stalls and a mixture of refusals and retries.
- [Stage tests](../tests/streets-game.test.mjs) walk right through all fourteen streets from every starting point. At each saved checkpoint they first lose a life and check the restart. They leave guards in place for several turns, then remove opponents directly to isolate scrolling, clear delay, bonus and the next street. [The last rider](../tests/last-rider.test.mjs) is left on the street on ten and the Plaza: the fight after him must still take place.
- [Menu starts](../tests/gameplay/menu-streets.test.mjs) play the three initial street choices with keyboard input alone. They react to nearby enemies, fight through the gate and check the bonus and successor. The later streets have separate combat and progression coverage.
- [Session tests](../tests/session-lifecycle.test.mjs) check lost lives, time bonuses and demo exits. [Initials](../tests/name-entry.test.mjs) follow the player through the table and into a fresh game.

## Camera and shake

[Camera tests](../tests/gameplay/camera.test.mjs) exercise both the camera alone and standing jumps, running jumps and jump kicks in a live street. They check prefill, partial steps, follow and release thresholds, alternating travel, edge contact, cancellation, overlapping requests and recovery after a failed presentation. A shake shifts the view up a little while the callback is pending and leaves horizontal progress unchanged. [Frame tests](../tests/frame-shake.test.mjs) check that the HUD stays fixed, that the newly revealed rows come from the same panorama and that a jump moves scenery and opponents together between turns at two resolutions. [Panorama tests](../tests/panorama-surface.test.mjs) check every column as the street appears below the panel and behind the actors.

## Review a change

1. Reproduce the smallest failure on a clean build. Keep inputs, initial position, random choices and clock fixed.
2. Compare the first differing drawing, hit, wave or camera position. Check what follows, including recovery, points and the next checkpoint. Keep temporary screenshots and reports under `test-results`.
3. If the behavior is intentional, update only those named expectations and explain the change. Confirm the previous expectation failed for the intended reason and nearby cases still pass.
4. Run `npm run test:gameplay` again, then the [project checks](../AGENTS.md#verification). Use the [Chromium suite](../tests/browser-e2e/README.md) for changes visible in the browser.
