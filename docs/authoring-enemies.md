# Authoring an enemy

An enemy is one file: an `enemy({ ... })` that names its pictures, what it can take and its hits, a class with its moves, and the sounds it makes. The shipped enemies are written the same way ([`bulldog.ts`](../src/actors/bulldog.ts) is a short one).

## A whole enemy

This is [`examples/stomper/stomper.ts`](../examples/stomper/stomper.ts). It walks at the player, stamps when it is close, flinches when struck, falls when its health is gone and walks off when its time is up. The last three are written nowhere: `CombatantActor` does them with the poses named in `fighter`.

```ts
// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import type { ActorSequence } from 'badstr/actors/actor.js';
import { CombatantActor } from 'badstr/actors/combatant.js';
import { enemy } from 'badstr/actors/enemy.js';
import { Impact } from 'badstr/actors/action.js';
import { step } from 'badstr/actors/shared/frames.js';
import { SoundPriority } from 'badstr/actors/sound-priority.js';
import { Track } from 'badstr/audio/index.js';

/** How close the player must come (world units) for the stomper to stomp. */
const STOMP_REACH = 60;

/** The stamp: two low notes. */
export const thud = new Track([
  function* (composer) {
    yield composer.C2(3);
    yield composer.G1(9);
  },
]);

export const stomper = enemy({
  name: 'stomper',
  // The pictures are stomper/stand, walk, stomp, hurt and down; a pose states only what its picture cannot tell.
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  enters: { right: { health: 2, timeoutFrames: 480 } },
  hits: { stomp: { impact: Impact.Low, height: 40, near: 10, far: 60, damage: 1 } },

  actor: ({ poses, hits }) => {
    const stride = [
      step(poses.Stand, { hold: 3, ground: true, speed: 3 }),
      step(poses.Walk, { hold: 3 }),
    ];

    return class StomperActor extends CombatantActor {
      *begin(): ActorSequence {
        this.face('partner');
        this.react('interruptible', () => this.horizontalPlayerDistance() < STOMP_REACH, {
          create: () => this.stomp(),
        });

        for (;;) {
          yield* this.presentFrames(stride);
        }
      }

      *stomp(): ActorSequence {
        yield this.presentFrame(step(poses.Stand, { hold: 6, stop: true }));
        // With the priority of a jump: it does not cut across one, nor one across it.
        this.sound(thud, SoundPriority.jump, 'the stomper stamps');
        this.strike(hits.stomp);
        yield this.presentFrame(step(poses.Stomp, { hold: 8 }));
        yield this.refresh();
      }
    };
  },
});
```

To make your own:

1. Copy `examples/stomper` and rename the folder, the files and the `name`. The folder of pictures has the enemy's name.
2. Draw a PNG for each pose in `pictures/<name>/`: the pose `WalkWide` is `walk-wide.png`. It is indexed with the game's palette, 255 is transparent, and it is cropped so that the figure touches all four edges ([assets/README.md](../assets/README.md)).
3. Copy [`tests/stomper-enemy.test.mjs`](../tests/stomper-enemy.test.mjs), which puts the enemy on a street and plays it, then run `npm run build` and `node --test tests/<name>-enemy.test.mjs`.

A name you did not declare (`poses.Stnad`) does not compile. A missing picture, a name already taken, a timeout that is not a multiple of 16 and the like stop the game when it is built, with a message that says what to change.

The rest of this guide is for looking things up. The larger example is the Lurker ([`lurker.ts`](../examples/lurker/lurker.ts)): it throws pebbles, leaps, answers its first blow in its own way and has a page of its own.

## Numbers

| Number                    | Unit                                                                                                                       |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Distance, height, size    | World units, whatever resolution the pictures are drawn at. Up is positive.                                                |
| Ahead and behind          | Along the way the actor faces: positive is ahead, negative is behind.                                                      |
| `speed`                   | World units per frame. 3 to 4 is a walk, 6 to 14 a rush or a thrown thing.                                                 |
| `hold`, `timeoutFrames`   | Frames, 18 a second. `timeoutFrames` is a multiple of 16; the shipped enemies stay 240 to 1,440 frames (13 to 80 seconds). |
| Chances                   | Percent.                                                                                                                   |
| `near` and `far` of a hit | World units, even numbers (an odd one is refused).                                                                         |

## The declaration

| Field            | What it says                                                                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | Its kind and the folder of its pictures.                                                                                                            |
| `poses`          | Its pictures by name. `{}` is enough: the feet are then under the middle of the picture, and a hit lands anywhere on it.                            |
| `fighter`        | The three poses a fighter needs: `stand`, `hurt` and `fallen`.                                                                                      |
| `reactions`      | A pose for one part of a reaction, where `fighter` is not enough: `{ walkSecond: 'Walk' }`. The parts are `ReactionRole` in `shared/pose-sheet.ts`. |
| `enters`         | `right` and `left`, the edges it can come in from, each with its `health` and, if it does not stay for good, `timeoutFrames`.                       |
| `size`           | How much of the street it needs; `Ordinary` if not stated. See [Sizes](#sizes).                                                                     |
| `hits`           | What its attacks reach and do. See [Hits](#hits).                                                                                                   |
| `companions`     | What it makes while it fights: a blade, a thrown pebble. See [Throwing something](#throwing-something).                                             |
| `pictureOptions` | `common`: the `anchor` and `hurt` of every pose that states none. `artScale`: the resolution of the pictures (the renderer draws only 1 for now).   |
| `actor`          | A function that gets `{ poses, hits }` and returns the class.                                                                                       |

It gives a street `stomper.cast` and a game `stomper.family(pictures)`.

A sound of its own is a value beside it (`thud` above), which a move passes to `this.sound`: [The sounds of the game](../src/sounds/README.md) says how one is written. The shipped ones are imported from [`index.ts`](../src/sounds/index.ts) there.

## Poses

A pose states only what its picture cannot tell:

```ts
Pounce: { anchor: 20, hurt: { near: 8, far: 30, floor: 24, ceiling: 80 } }
```

- `anchor`: how far the actor's origin is from the picture's left edge when it faces right. Put it under the feet. Facing left mirrors the picture around it.
- `hurt`: where a hit can land: `near` to `far` ahead of the origin, `floor` to `ceiling` above the ground. A standing figure is about 24 to 80, one lying down 4 to 26.
- `picture`: another pose's picture (`picture: 'Hurt'`), or `null` for a pose that draws nothing (it then states `anchor` and `hurt`).

The width and height come from the picture.

## Moves

A move is a generator. It shows one step after the other, and what it does between two steps happens at that moment:

```ts
*stomp(): ActorSequence {
  yield this.presentFrame(step(poses.Stand, { hold: 6, stop: true }));
  this.sound(thud, SoundPriority.jump, 'the stomper stamps');
  this.strike(hits.stomp);
  yield this.presentFrame(step(poses.Stomp, { hold: 8 }));
  yield this.refresh();
}
```

`step(pose, { ... })` takes:

- `hold`: how many frames the picture stays up; 1 if not stated.
- `speed`: the speed from here on. It stays until another step sets one or says `stop: true`.
- `shift`: the height gained in this step, negative for a drop. It adds up: a jump's shifts come back to zero, or its last step says `ground: true`.
- `ground: true`: puts the actor on the ground.

Signals (`presentFrame`, `refresh`, `resume`, `remove`) are yielded, other moves are played with `yield*`, everything else is a plain call. Lint reports a signal that is not yielded.

End a move with `refresh()` to go back to the start, or with `remove()` to leave the street.

`begin()` is what the enemy does when it appears. An enemy with several beginnings writes `starts` instead, by name (`{ [SpawnBehavior.Default]: () => this.approach() }`, see the Lurker).

### Reacting

`react(phase, test, { create })` says: when `test` holds, play this instead. An actor has one reaction for each phase, a new one replaces the old, and one that fires is gone until it is installed again. The test is asked between two steps, when the hold of the step shown has run out.

- `'interruptible'`: not while the action may be broken in on by nothing. This is the one to use.
- `'always'`: even then. It ends when a new action begins.

### What may interrupt a move

Every action begins open to anything. `setInterruption` changes that from then on:

- `Interruption.ByAnything`: blows, signals and the `'interruptible'` reaction.
- `Interruption.ByHitsOnly`: a blow and the reaction, but not a signal.
- `Interruption.ByNothing`: nothing. Blows pass through, and a death waits until the action ends.

## Hits

```ts
hits: { stomp: { impact: Impact.Low, height: 40, near: 10, far: 60, damage: 1 } }
```

- `near` and `far`: how far ahead it reaches, measured from the attacker's origin. A negative `near` starts behind it.
- `height`: how high above the ground it strikes, or a range `{ top: 80, bottom: 20 }`. It lands when it overlaps the `hurt` of the pose the target shows.
- `damage`: the health it costs the player.
- `impact`: what the target does.

| `Impact`      | What the target does                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Knockdown`   | Leaves as it does on a timeout: no health cost, no reaction poses (what a knockdown does to the player is the player's own). |
| `Light`       | A small hit: turns to the attacker and skids away along the ground, then carries on.                                         |
| `Low`         | Struck, flinches, skids away.                                                                                                |
| `Upper`       | Struck high, skids away.                                                                                                     |
| `Stagger`     | Struck, then a few steps of its own that stop where it is.                                                                   |
| `Forward`     | Struck, then steps forward.                                                                                                  |
| `Knockback`   | Flies back, lands and slides while the attacker still holds it, then gets up.                                                |
| `Linked`      | Held by the attacker's move: drops, reels, skids away; ends early when the attacker lets go.                                 |
| `Airborne`    | Thrown into the air (takes the airborne size), tumbles, lands, and gets its own size back.                                   |
| `Lift`        | Lifted by a grab (takes the held size) and released when the attacker lets go.                                               |
| `Combination` | Pulled in again and again while the attacker's combination goes on, one health cost each; ends when it ends.                 |
| `HeldStrike`  | Held and struck over and over (it sways to and fro) until the attacker finishes with a slam.                                 |
| `Transform`   | Drawn into the fight cloud and spun there until the attack that holds it ends.                                               |

An enemy answers these by itself, and loses its health inside the reaction. To answer differently:

- A blow that does not move it: `protected override readonly unanswered = [Impact.Lift]`.
- Another way to leave or to die: override `whenTimedOut` or `whenDead`, a move that ends with `remove()`.
- Anything else: override `impactResponse(impact)`. Return `this.reaction(() => this.staggered(), 'stagger')` for a move of its own (it costs health only if it calls `loseStamina`), `super.impactResponse(impact)` for the usual answer, or `undefined` to let the blow pass through.

## Throwing something

A thrown thing is a `companion({ name, size: ActorSize.Prop, health, poses, hits, actor })` listed in `companions`. If it flies straight ahead, its class extends `ProjectileActor` and plays `flyUntilHit`; if it flies another way, it extends `EffectActor` and writes its own loop (the basketball, [`basket-baller.ts`](../src/actors/basket-baller.ts)). The enemy throws it with:

```ts
this.launch({
  kind: pebble.name,
  behavior: SpawnBehavior.Default,
  xOffset: 24,
  yOffset: 20,
  inheritFacing: true,
});
```

Only one prop is on the street at a time, of any kind. While one is there, `launch` returns `false` and nothing is thrown.

## Sizes

Four things can be on the street beside the player, and at most two of them are enemies (a speech bubble counts as one). The size says which fit together:

| Size             | Width it is laid out for | Fits                                                                                         | Who may share the street                            |
| ---------------- | ------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `Ordinary`       | 48                       | An ordinary figure, up to 48 wide and, as the shipped enemies are, 84 tall (the Lurker too). | Two of them, or one with a tall one.                |
| `Tall`           | 48                       | A narrow figure that stands the height of the field (the basket baller).                     | The same, two at most.                              |
| `Bubble`, `Wide` | 96                       | A wide, low-hanging picture across the top (the speech bubble).                              | Beside walkers; a bubble gives way to a tall enemy. |
| `BothPlaces`     | 96                       | A figure of the whole field (the motorcyclist).                                              | Nothing else.                                       |
| `Player`         | 72                       | The player's own pictures.                                                                   | One holder.                                         |
| `Prop`           | 24                       | A thrown or held thing up to about 24 wide (the pebble is 16).                               | One prop at a time, of any kind.                    |

An ordinary or tall enemy that finds no room is dropped and the street goes on without it. The others wait. The reasons stand beside the sizes in [`actor-size.ts`](../src/actors/actor-size.ts).

## What a class can use

The class extends `CombatantActor`, which extends `Actor`. You write hooks and call verbs.

- **Hooks:** `initialBehavior`, `impactResponse`, `signalResponse`, `deathResponse`, `timeoutResponse`, `whenDead`, `whenTimedOut`.

`initialBehavior` reads `starts`; override it only when a start depends on more than its name. The responses choose an action: `signalResponse` when another actor sends a signal (a blast), the others as their names say. `whenDead` and `whenTimedOut` are the moves `deathResponse` and `timeoutResponse` play.

A verb returns nothing, or a flag, unless it says that it yields a signal.

_Show and move_

- `presentFrame(frame)`: show a frame's pose for its hold and set its speed and height; yields a signal.
- `presentFrames(frames)`: `yield*` it to show a list of frames, one after the other.
- `nudge(distance)`: shift the actor along its heading just before the next frame (positive is forward).
- `face(mode)`: turn the actor; each `mode` is one way of choosing the side (toward or away from its heading, the attacker, the partner, or fixed left); the type documents them.

_Act on others and on the world_

- `strike(hit)`: test the hit's reach from this actor and, if it lands, tell the target which hit struck it; returns whether it did.
- `launch(thrown)`: put a linked thing into play (a blade, a purse, a ball) from a `LaunchedSpawn`; returns `false` when it could not.
- `broadcast(signal)`: send a signal to every other actor on screen.
- `loseStamina(damage)`: take health from this actor, never below zero.
- `award(points)`: add to the player's score.
- `sound(sound, priority, reason)`: ask for a sound (`src/sounds/`, or your own). It is heard only over one of a lower `priority`, so an equal one does not interrupt; `SoundPriority` (`src/actors/sound-priority.ts`) has those of the game. The `reason` is a few words for whoever looks into what plays.
- `changeSize(request)`: borrow another size (`{ size }`, with the place to try first as `prefer`), or give it back with `'previous'`; returns `false` when the street has no room for it.
- `takePartner(other)`: record that this actor is linked to `other` (its attacker, spawner or last broadcaster, or the player). Every write of a link goes through it; the scalper overrides it to keep its encounter count, which the original holds in the same byte.
- `setPlayerAttackerHeading()`: make the player react as if hit from this actor's side.

_Decide and react_

- `select(behavior, label, policy)`: build the action a hook returns. The label names it; give each action its own.
- `react(phase, test, { create }, { setAside }?)` and `stopReaction(phase)`: install and clear a [reaction](#reacting); the `test` should only ask. `setAside: true` keeps the action it interrupts, so that `resume()` can carry on with it.
- `setInterruption(interruption)`: from this point of the action on, what may interrupt it: anything (`Interruption.ByAnything`, how every action begins), hits only (`ByHitsOnly`) or nothing (`ByNothing`).
- `leaveAtScreenEdge(exit)`: the reaction that runs `exit` once the actor is in the band at the edge of the screen. It uses `roamFreely()` (nothing keeps the actor inside the field any more) and `isInExitBand()` (whether it stands in that band), which a walk-off of your own uses too. `restoreAssetAndRefresh()` lands, gives back a borrowed size and refreshes: what `whenDead` and `whenTimedOut` do unless an enemy says otherwise.
- `chance(percent)`: true in that many rolls of a hundred, from the injected random draw (never `Math.random`); odds are written as percent.
  The draw has 200 values, so odds come in half percents (`chance(44.5)`); a chance of 0 or less never happens and 100 or more always does. It is one request for a draw whatever the odds.
- `horizontalPlayerDistance()`: how far the player is along the street, in world units.
- `partnerCommandMatches()`: whether the partner is still doing the action this one was partnered with.
- `countedPasses(passes)`: the passes of a stretch that repeats a count of times, local to that place of the action, so it survives a suspension and a resume: `const barks = this.countedPasses(move.barks); do { ... } while (barks.another());`. A counted stretch runs at least two passes (the original's loop tests after its second pass), so fewer than two is an error.
- `carriedCountLeft(passes)`: not for a new enemy. It is the one counter per actor that the moves of the granny, the gorilla and the scalper hand on from one stretch to the next.

_End the action_

- `refresh()`: end this action and let selection start the next one; yields a signal.
- `resume()`: go back to an action that was set aside and carry on where it left off; yields a signal.
- `remove()`: free the slot and its place in the street; yields a signal.
- `setAsideAction()`: keep the current action so a reaction may interrupt it and `resume()` it later (a side effect, so it is a call of its own, never a `react` test).

_End the action_

- `refresh()`: end this action and begin the next one; yields a signal.
- `resume()`: go back to an action that was set aside and carry on where it left off; yields a signal.
- `remove()`: leave the street; yields a signal.
- `setAsideAction()`: keep the current action, so that `resume()` can carry on with it.

`CombatantActor` (`src/actors/combatant.ts`) adds what every walking, striking enemy uses: `playSteps(steps, hit?)` (show each step, striking after each pose when given a hit), `alignPartnerAnchor(pose)`, `whenHoldEnds(hold)` (the reaction that ends a hold: it runs the hold's finish when the linked attack's state ends it, or its recover when it has seen the attacker move on), `reaction(behavior, label, policy?)` (a selection that nothing may interrupt), `isStaminaDepleted()`, `roamAndReturn()` and `keepInsideStreet()` (what the screen edge does to the actor), `isPlayerWithinMarginalReach()`, `isPlayerWithinStageReach()`, `isBeyondEntryLimit()`, `commandUnchanged()`, `partnerActionActive()` and `endHeldStrikeSound()`. `EffectActor` (`src/actors/effect.ts`), the base of thrown things and particles, adds the recovery sequences and their tests: `removeParticle`, `beginFixedRecovery`, `fallingRecovery`, `restartFacingRecovery`, `isAboveHighRowLimit`, `applyRandomHeightOffsetAndResetMotionPhase`, `beginRecovery`, `restartRecoveryCountdown`, `advanceRecovery`, `copyPartnerMovementFacing`, `chooseRandomHeightPhase`, `saveFixedAction`, `saveWhenFacingChanges` and `snapshotFacing`.

Two flags tell the player's moves what they hold, both false unless the class says otherwise: `tooHeavyToLift` (the player strains and collapses) and `answersHoldWithBubble` (a speech bubble appears).

Everything an actor may use of the game is `this.game` ([`context.ts`](../src/actors/context.ts)). An actor knows nothing of the keyboard, the status panel or the session: the player reads its buttons from `this.game.controls` (`Controls` in the same file), as a `Set` of `Button`s, the street and the score are `this.game.play`, and a blow reports whom it struck through `this.game.onStruck`.

## Names of your own

Kinds and hits are names you declare. For a new impact, signal or way of entering, add the name to the list it belongs to, so that a misspelt one does not compile:

```ts
declare module 'badstr/actors/action.js' {
  interface FamilyBehaviors {
    tumble: true; // also FamilyImpacts and FamilySignals
  }
}
```

An impact of your own is answered only by enemies whose `impactResponse` knows it.

## Testing

[`tests/adapters/play-stage.mjs`](../tests/adapters/play-stage.mjs) plays the real game without a page:

```js
const families = [...FAMILIES, stomper.family(pictures)];
const stage = startCast({ families, cast: [{ preset: 'stomper', x: 300 }] }); // or startStreet({ streets, families, streetId })

stage.update(60); // play 60 frames
stage.blow('stomper', Impact.Low); // a blow reached it
stage.timeout('stomper'); // its time ran out
stage.until(() => !stage.present('stomper')); // frames it took, or null after 600
```

Assert on what the game shows: `stage.first(kind).health`, `.x`, `.shownPose?.image`, `stage.player.health`. Every draw is 0 unless you pass `random`. `traceMove` ([`move-trace.mjs`](../tests/adapters/move-trace.mjs)) lists where an actor is at each update, which shows a jump's arc.

## A page of your own

[`examples/lurker/page.ts`](../examples/lurker/page.ts) is a game with one more enemy and its street, in a page beside the shipped one:

```sh
npm run build
node tools/build/build-page.mjs examples/lurker/page.ts dist/lurker-page.js lurker=examples/lurker/pictures
npm start       # then open /dist/lurker-page.html
```

A street lets the enemy in with `yield scene.spawn(stomper.cast, 'Stomper', { from: 'right' })`; [Authoring a street](authoring-streets.md) has the rest.

## Rules

- Read another actor again after each yield; do not keep what it was.
- Turn with `face(...)`. Never write `state.facing` or `state.direction`.
- Keep a move's progress in its own variables: a move that was set aside carries on with them.
- Chance comes from `this.chance(percent)`, never from `Math.random`. Moving a draw or a sound to another moment changes the recorded plays of a shipped enemy.
- Link actors with `takePartner`, never by writing `linked`.
- A change to a shipped enemy must keep every gameplay tape on its baseline (`npm run check:rules`).
