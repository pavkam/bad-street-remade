# Authoring an enemy

An enemy declaration brings together its pictures, attributes, hits and a factory for its moves. Each arrival gets a fresh object. The moves close over that object, so counters and suspended moves belong to just one arrival.

## A whole enemy

This is [`examples/stomper/stomper.ts`](../examples/stomper/stomper.ts). It walks at the player, stamps when it is close, flinches when struck, falls when its health is gone and walks off when its time is up. The last three are written nowhere: `Fighter` does them with the poses named in `fighter`.

```ts
// An enemy written from docs/authoring-enemies.md alone: the Stomper walks at the player and stamps
// when close. Its pictures, its two moves, its one hit and its one sound are its own.
import pictures from 'badstr:pictures:./pictures/stomper';
import { fighter } from 'badstr/units/enemies/fighter.js';
import { enemy } from 'badstr/units/declaration.js';
import { hit } from 'badstr/units/hit.js';
import { Impact } from 'badstr/units/impact.js';
import { step } from 'badstr/units/shared/frames.js';
import { HIT } from 'badstr/sounds/effects/cue.js';
import { renderedCue } from 'badstr/sounds/effects/index.js';
import type { UnitSequence } from 'badstr/units/unit-script.js';

/** How close the player must come (world units) for the stomper to stomp. */
const STOMP_REACH = 60;

/** The stamp: two low notes. It has no recording, so it is worked out from its score when it first sounds. */
export const thud = renderedCue(
  'thud',
  {
    parts: [
      {
        wave: 'square',
        notes: [
          { note: 'C2', ms: 83 },
          { note: 'G1', ms: 250 },
        ],
      },
    ],
  },
  HIT,
);

/** The stomper brings its own pictures, attacks and moves into any street. */
export const stomper = enemy({
  pictures,
  name: 'stomper',
  hits: {
    stomp: hit(Impact.Combination, { height: 40, near: 10, far: STOMP_REACH, damage: 1 }),
  },
  // The pictures are stomper/stand, walk, stomp, hurt and down; a pose states only what its picture cannot tell.
  poses: { Stand: {}, Walk: {}, Stomp: {}, Hurt: {}, Down: {} },
  fighter: { stand: 'Stand', hurt: 'Hurt', fallen: 'Down' },
  attributes: { health: 2, timeoutMilliseconds: 26667 },
  enters: { right: {} },

  unit: ({ poses, hits }) => {
    const stride = [
      step(poses.Stand, { milliseconds: 167, ground: true, unitsPerSecond: 54 }),
      step(poses.Walk, { milliseconds: 167 }),
    ];

    return fighter((base) => {
      const actor = Object.assign(base, {
        *begin(): UnitSequence {
          actor.face('partner');
          actor.react('interruptible', {
            when: () => actor.horizontalPlayerDistance() < STOMP_REACH,
            play: () => actor.stomp(),
          });

          for (;;) {
            yield* actor.presentFrames(stride);
          }
        },

        *stomp(): UnitSequence {
          yield actor.presentFrame(step(poses.Stand, { milliseconds: 333, stop: true }));
          actor.sound(thud, 'the stomper stamps');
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

## Make your own enemy

1. Copy `examples/stomper` and rename the folder, the files and the `name`. The folder of pictures has the enemy's name.
2. Put the base PNG and any extra animation frames for each pose in `pictures/<name>/`. Name the file for `WalkLongStride` `walk-long-stride.png`. Import `badstr:pictures:./pictures/<name>` in the unit file. The build resolves the path relative to that file and includes the images in both Node and browser builds.
3. Copy [`tests/stomper-enemy.test.mjs`](../tests/stomper-enemy.test.mjs), which puts the enemy on a street and plays it, then run `npm run build` and `node --test tests/<name>-enemy.test.mjs`.

A name you did not declare (`poses.Stnad` or `hits.stmop`) does not compile. A missing picture, a name already taken, an invalid timeout and the like stop the game when it is built, with a message that says what to change.

The rest of this guide is for looking things up. The larger example is the Lurker ([`lurker.ts`](../examples/lurker/lurker.ts)): it throws pebbles, leaps, answers its first blow in its own way and has a page of its own.

## Numbers

| Number                                | Unit                                                                                                                      |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Distance, height, size                | World units, whatever resolution the pictures are drawn at. Up is positive.                                               |
| Ahead and behind                      | Along the way the unit faces: positive is ahead, negative is behind.                                                      |
| `unitsPerSecond`                      | World units per second. A walk covers 54 to 72, a rush or throw covers 108 to 252.                                        |
| `milliseconds`, `timeoutMilliseconds` | Pose durations use the nearest simulation step. Enemy timeouts use the nearest shared street pulse (about once a second). |
| Chances                               | Percent.                                                                                                                  |
| `near` and `far` of a hit             | World units, even numbers (an odd one is refused).                                                                        |

## The declaration

| Field            | What it says                                                                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`           | Its kind and the default folder for its pictures.                                                                                                   |
| `poses`          | Its pictures by name. `{}` is enough: the feet are then under the middle of the picture, and a hit lands anywhere on it.                            |
| `fighter`        | The three poses a fighter needs: `stand`, `hurt` and `fallen`.                                                                                      |
| `reactions`      | A pose for one part of a reaction, where `fighter` is not enough: `{ walkSecond: 'Walk' }`. The parts are `ReactionRole` in `shared/pose-sheet.ts`. |
| `enters`         | `right` and `left`, the edges it can come in from: `{}`, or the `health` and `timeoutMilliseconds` it has there when the two edges differ.          |
| `attributes`     | What differs from an ordinary enemy: its `health`, its `size`, how long it stays, what does not move it. See [Attributes](#attributes).             |
| `lines`          | The words it mutters when it arrives, is hurt and so on (`EnemyLines`). Each names a [bubble](../assets/graphics/bubbles/). Omit to keep it quiet.  |
| `portrait`       | Its face on the status panel: `rest`, `idle` for the gag and `dazed`. The bulldog stands in for a kind without one.                                 |
| `companions`     | What it makes while it fights: a purse, a thrown pebble. See [Throwing something](#throwing-something). Also any other enemy whose file it imports. |
| `pictures`       | The PNGs used by this unit, imported individually or as a folder.                                                                                   |
| `pictureOptions` | `common`: the `anchor` and `hurt` of every pose that states none. `artScale`: the resolution of the pictures (the renderer accepts 1 and 2).        |
| `hits`           | Named [hits](#hits) used by this kind.                                                                                                              |
| `unit`           | A function that gets `{ poses, hits }` and returns a factory for each arrival.                                                                      |

In your [street](authoring-streets.md), set `units: [stomper]`. Inside a checkpoint write `yield* scene.spawn(stomper, 'Stomper')`. A single entrance needs no direction. The playfield chooses when there is space and creates a fresh actor for each arrival.

An enemy added to the shipped cast is also listed in two places outside its file: last in [the cast](../src/units/families.ts), and among [the lab's volunteers](../examples/punch-lab/settings.ts). Its face on the status panel is its `portrait`: three pictures of 28 × 32 in [`assets/graphics/hud/`](../assets/graphics/hud/), imported in its own file. The [HUD](../src/hud/hud.ts) shows the bulldog until it has one.

## Attributes

What an enemy is like, apart from its pictures and its moves, is one value of the type `Attributes` ([`enemies/index.ts`](../src/units/enemies/index.ts)). State only what differs from `DEFAULT_ATTRIBUTES`:

| Attribute             | Default        | What it says                                                                                                                 |
| --------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `size`                | `Ordinary`     | How much of the street it needs. See [Sizes](#sizes).                                                                        |
| `health`              | 3              | The blows it can take, as the reactions count them.                                                                          |
| `timeoutMilliseconds` | none: it stays | Milliseconds before the street sends it away.                                                                                |
| `tooHeavyToLift`      | `false`        | The player strains against it and collapses, and it shakes off a transformation.                                             |
| `unanswered`          | none           | The blows that do not move it: `unanswered: [Impact.Lift]`.                                                                  |
| `headOutOfReach`      | `false`        | Too tall to be had by the head: a hit marked `atHead` does nothing to it, and it is told through `whenHeadMissed(attacker)`. |
| `bystander`           | `false`        | Somebody who should be left alone. The player can still hit it; the demo's brawler walks round it.                           |
| `alarming`            | `false`        | The player frets when it comes into the picture, as he does over a bomb.                                                     |

A sound of its own is a value beside it (`thud` above), which a move passes to `actor.sound`: [The sounds of the game](../src/sounds/README.md) says how one is written. The shipped ones are imported from [`index.ts`](../src/sounds/index.ts) there.

## Poses

A pose states only what its picture cannot tell:

```ts
Pounce: { anchor: 20, hurt: { near: 8, far: 30, floor: 24, ceiling: 80 } }
```

- `anchor`: how far the unit's origin is from the picture's left edge when it faces right. Put it under the feet. Facing left mirrors the picture around it.
- `hurt`: where a hit can land: `near` to `far` ahead of the origin, `floor` to `ceiling` above the ground. A standing figure is about 24 to 80, one lying down 4 to 26.
- `picture` can name another pose on this sheet (`'Hurt'`) or a file in the owner’s folder (`'gorilla/thrown-banana'`). Set it to `null` for a blank frame and supply `anchor` and `hurt`.

The width and height come from the picture. Name each frame after the visible action. For example, `JumpKickLegExtended` and `SpinKickLegExtended` describe two different poses with an outstretched foot.

### Animate a pose

Follow [Authoring a unit in motion](authoring-units.md) to check alignment, run a move in both directions and extract individual drawings with `--at` or `--extract`.

Keep the same pose while only the drawing changes. The [player](../src/units/player.ts) uses four walking poses, each with a second drawing halfway through its hold. All eight drawings keep the same stride length. Give the pose its own PNG first, then list the other file names in order without their folder or extension.

```ts
WalkRearFootRaised: { frames: ['walk-foot-passing'] },
FightingStance: {
  frames: ['guard-breath', 'guard-fists-up', 'guard-breath'],
  durationMs: 960,
  loop: true,
},
```

Every drawing must fit the base PNG’s canvas. Keep the planted foot in place with transparent padding. A single pass divides the hold equally and keeps the last drawing. Set `durationMs` for a pass that spans multiple steps of the same pose, such as a punch through contact and recovery. Set `loop: true` to repeat it while the pose remains visible. The guard above shows each drawing for 240 ms, including the base. Each actor starts its own loop. Changing pose interrupts it immediately.

Use a separate move step when the feet should move in the world, a blow should land or the hurt box should change. Extra drawings only change pixels.

## Moves

A move is a generator. It shows one step after the other, and what it does between two steps happens at that moment:

```ts
*stomp(): UnitSequence {
  yield actor.presentFrame(step(poses.Stand, { milliseconds: 333, stop: true }));
  actor.sound(thud, 'the stomper stamps');
  actor.strike(hits.stomp);
  yield actor.presentFrame(step(poses.Stomp, { milliseconds: 444 }));
  yield actor.refresh();
}
```

`step(pose, { ... })` takes:

- `milliseconds` sets the pose duration. Omit it for a single simulation step.
- `unitsPerSecond`: sets a speed along the current heading. It lasts until another step changes it or uses `stop: true`.
- `shift`: the height gained in this step, negative for a drop. It adds up: a jump's shifts come back to zero, or its last step says `ground: true`.
- `ground: true`: puts the unit on the ground.

Signals (`presentFrame`, `refresh`, `resume`, `remove`) are yielded, other moves are played with `yield*`, everything else is a plain call. Lint reports a signal that is not yielded.

End a move with `refresh()` to go back to the start, or with `remove()` to leave the street.

`begin()` is what the enemy does when it appears. An enemy with several beginnings writes `starts` instead, by name (`{ [SpawnBehavior.Default]: () => actor.approach() }`, see the Lurker).

### Reacting

A move can watch several conditions at once. List them in priority order. The first match starts its move and consumes the list. If none match, the unit tests them again at the next pose boundary. Calling `react` again replaces the list for that phase, so a repeating patrol can update its choices.

```ts
actor.react(
  'interruptible',
  { when: () => actor.isStaminaDepleted(), play: () => actor.retreat() },
  { when: () => actor.horizontalPlayerDistance() < 60, play: () => actor.stomp() },
);
```

- `'interruptible'`: not while the action may be broken in on by nothing. This is the one to use.
- `'always'`: even then. It ends when a new action begins.

### What may interrupt a move

Use [`responses`](../src/units/action.ts) inside the object passed to `Object.assign(base, …)` to override individual events. For example, the bulldog ignores a lift and uses its own knockback. Other impacts still use the fighter's reactions.

```ts
answerToImpact: responses(base.answerToImpact, {
  [Impact.Lift]: () => undefined,
  [Impact.Knockback]: (): ActionSelection => actor.reaction(() => actor.timeoutKnockback(), 'impact:Knockback'),
}),
```

Use `answerToSignal: responses(base.answerToSignal, { … })` for signals from other units. Select the move in the handler and put its effects inside the move. The playfield can ask which move a hit would trigger before it checks reach.

Every action begins open to anything. `setInterruption` changes that from then on:

- `Interruption.ByAnything`: blows, signals and the `'interruptible'` reaction.
- `Interruption.ByHitsOnly`: a blow and the reaction, but not a signal.
- `Interruption.ByNothing`: nothing. Blows pass through, and a death waits until the action ends.

## Hits

Declare each [hit](../src/units/hit.ts) in `hits` beside the poses. The `unit` callback gets both maps, so a move can call `actor.strike(hits.stomp)`. The call returns `true` when a target takes the hit.

The [playfield](../src/playfield/combat.ts) visits potential targets newest first and the player last. It skips the attacker, checks `canStrike(target, hit)` and `acceptsHit(hit, attacker)`, then measures reach from the last displayed poses. The first matching target receives the hit through `receiveHit(attacker, hit)`. Override `answerToImpact` to choose a different reaction while keeping the usual interruption, alignment and hold rules.

For a shock wave that reaches several targets in one move, use `hit(Impact.Knockdown, { height: 40, near: 0, far: 80, targets: 'all' })`. Each victim reacts in play order and remembers its attacker. The player’s opponent gauge follows the first contact. The default, `targets: 'first'`, selects one victim for a follow-up.

Use `canStrike(target, hit)` to choose opponents per move and `acceptsHit(hit, attacker)` to reject particular attacks. Override `hearsSignal(signal, sender)` to decide which broadcasts reach the unit. Ignoring a signal this way leaves the unit’s partner alone.

- `near` and `far`: how far ahead it reaches, measured from the attacker's origin. A negative `near` starts behind it.
- `height`: how high above the ground it strikes, or a range `{ top: 80, bottom: 20 }`. It lands when it overlaps the `hurt` of the pose the target shows.
- `damage`: the health it costs the player; none if not stated.
- `contactAhead`: how far ahead of the attacker the target is held while the hit lasts. Leave it out and the target stays where it is.
- `atHead: true`: it needs the target's head, so it falls short of one with `headOutOfReach`.
- `impact`: what the target does.

| `Impact`      | What the target does                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Knockdown`   | Leaves as it does on a timeout: no health cost, no reaction poses (what a knockdown does to the player is the player's own). |
| `Light`       | A small hit: turns to the attacker and skids away along the ground, then carries on.                                         |
| `Low`         | Struck, flinches, skids away.                                                                                                |
| `Upper`       | Struck high, skids away.                                                                                                     |
| `Stagger`     | Struck, then a few steps of its own that stop where it is.                                                                   |
| `Forward`     | Struck, then steps forward.                                                                                                  |
| `Knockback`   | Flies back, lands and slides while the attacker still holds it, then gets up (through its `gettingUp` pose, if it has one).  |
| `Linked`      | Held by the attacker's move: drops, reels, skids away; ends early when the attacker lets go.                                 |
| `Airborne`    | Thrown into the air (takes the airborne size), tumbles, lands, and gets its own size back.                                   |
| `Lift`        | Lifted by a grab (takes the held size) and released when the attacker lets go.                                               |
| `Combination` | Pulled in again and again while the attacker's combination goes on, one health cost each; ends when it ends.                 |
| `HeldStrike`  | Held and struck over and over (it sways to and fro) until the attacker finishes with a slam.                                 |
| `Transform`   | Drawn into the fight cloud and spun there until the attack that holds it ends.                                               |
| `Dust`        | Dirt in the eyes: stands rubbing them for a moment. It costs no health and works once on each fighter.                       |
| `Smother`     | A cat on the face. Only the cat deals it and only the player answers it.                                                     |

The player answers five of them: `Combination` (he falls, and it costs him the hit's `damage`), `Lift` (spun round first, then the same), `Linked` (thrown along an arc) and `Knockdown` (slides along the ground); the last two cost him the game's price of a knockdown. The fifth is `Smother`: he staggers about blind while the cat claws him, and it costs him the hit's `damage`. The cat asks `hasCatOnFace` how long it may hold on, and makes its own noise. That one is the cat's, and the others are his own blows and pass him by, so give an enemy's hit one of the first four.

An enemy answers these by itself, and loses its health inside the reaction. To answer differently:

- A blow that does not move it: name it in the attribute `unanswered`.
- Another way to leave or to die: override `whenTimedOut` or `whenDead`, a move that ends with `remove()`.
- For other reactions, save `const originalAnswerToImpact = base.answerToImpact` before replacing `answerToImpact(impact)`. Return `actor.reaction(() => actor.staggered(), 'stagger')` for a move of its own (it costs health only if it calls `loseStamina`), `originalAnswerToImpact(impact)` for the usual answer, or `undefined` to let the blow pass through.

## Throwing something

Define a projectile in its own file, as in [`pebble.ts`](../examples/lurker/pebble.ts). Keep the PNGs beside the thrower’s other poses. The Lurker and its pebble each import only the files they use. The pebble’s `pictures` and its `PebbleFlying` pose both use the key `lurker/pebble-flying`. Give the `companion` a name, `size: UnitSize.Prop` and a move. Import that definition into the throwing unit and include it in `companions: [pebble]`. Several actors can share the same companion. Its factory calls [`projectile(game, state)`](../src/units/projectiles/projectile.ts) and adds a starting move. Use `flyUntilHit` for straight flight or write a loop like the [basketball](../src/units/projectiles/basketball.ts). Have the enemy launch the object from its move.

```ts
actor.launch({
  kind: pebble.name,
  behavior: SpawnBehavior.Default,
  xOffset: 24,
  yOffset: 20,
  inheritFacing: true,
});
```

Only one prop is on the street at a time, of any kind. While one is there, `launch` returns `false` and nothing is thrown.

What it says aloud during a move is a companion too. Draw the words, declare the bubble beside the enemy with [`speechBubble`](../src/units/props/speech-bubble.ts), list it in `companions` and launch it with `yOffset: -1`:

```ts
export const damnKids = speechBubble('damn-kids-bubble', {
  BubbleDamnKids: 'old-man/bubble-damn-kids',
});
```

With several pictures one is drawn by lot. A third argument changes how the bubble rises or where it hangs, as for the granny's **!**. A bubble takes [room on the street](#sizes); the words an enemy only mutters go in `lines`.

An enemy can also call another one on from the edge of the street. The [pimp](../src/units/enemies/pimp.ts) imports his girl, lists her in `companions` and passes one of her `entries` to `actor.game.play.summon`, which returns `false` when there is no room for her. `hasRoomToSummon` asks first. A street that names him then has her too.

For an attack that stays with the fighter, draw the extended arm or weapon in the fighter’s pose. Keep its anchor and hurt box on the body. [`startSwing`](../src/units/enemies/swing.ts) reserves the shared space and returns `false` if it is taken. Give it a sequence of hits, one entry per update. A `null` holds the space without striking. The first entry runs before the fighter acts on the next update. The contact point scrolls with the street.

The [Black Belt](../src/units/enemies/black-belt.ts) releases the space on the last hit. The [gorilla](../src/units/enemies/gorilla.ts) can finish a swing through a stagger. The [thug](../src/units/enemies/thug.ts) turns before the final cut of his crossing slash.

## Sizes

Four things can be on the street beside the player, and at most two of them are enemies (a speech bubble counts as one). The size says which fit together:

| Size             | Width it is laid out for | Fits                                                                                         | Who may share the street                            |
| ---------------- | ------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `Ordinary`       | 48                       | An ordinary figure, up to 48 wide and, as the shipped enemies are, 84 tall (the Lurker too). | Two of them, or one with a tall one.                |
| `Tall`           | 48                       | A narrow figure that stands the height of the field (the dribbler).                          | The same, two at most.                              |
| `Bubble`, `Wide` | 96                       | A wide, low-hanging picture across the top (the speech bubble).                              | Beside walkers; a bubble gives way to a tall enemy. |
| `BothPlaces`     | 96                       | A figure of the whole field (the biker).                                                     | Nothing else.                                       |
| `Player`         | 72                       | The player's own pictures.                                                                   | One holder.                                         |
| `Prop`           | 24                       | A thrown or held thing up to about 24 wide (the pebble is 16).                               | One prop at a time, of any kind.                    |

While two enemies are out, the next one waits for one to leave. An ordinary or tall enemy that cannot fit beside the one that is out (a biker fills both places) is dropped, and the street goes on without it. The other sizes wait. The reasons stand beside the sizes in [`unit-size.ts`](../src/units/unit-size.ts).

## What a unit can use

Keep an individual unit’s state in the factory closure. If several units need to remember something together, declare an initializer once alongside their moves. For example, `function visits() { return { count: 0 } }` creates a new counter.

- `base.game.shared(visits)` returns the same counter to every caller in this game, across streets and sessions.
- `base.game.forPlayer(visits)` keeps a counter per player across streets. A new session starts fresh. The [granny](../src/units/enemies/granny.ts) keeps her throw chance for the game and her purse progress per player.

The function itself identifies the counter. Passing a new inline function on every call would make independent counters.

`fighter()` gives you a base object with the usual reactions to blows. Add your own hooks and moves with `Object.assign` and return the same object so shared moves can call the hooks you supply. Shorty and biker use `enemyUnit()` directly because they handle blows differently.

- **Hooks:** `initialBehavior`, `answerToImpact`, `answerToSignal`, `answerToDeath`, `answerToTimeout`, `whenDead`, `whenTimedOut`, `hearsSignal`, `canStrike`, `acceptsHit`, `isHeadOutOfReach`, `whenHeadMissed`, `whenStruck`, `whenGrabbed`, `drawnPose`.

`initialBehavior` reads `starts`; override it only when a start depends on more than its name. The four answers choose an action: `answerToSignal` when another unit sends a signal (a blast), the others as their names say. `whenDead` and `whenTimedOut` are the moves `answerToDeath` and `answerToTimeout` play. `whenGrabbed(holder)` runs after a successful grab. The bulldog uses it to show a speech bubble above the holder. `isHeadOutOfReach()` says that a blow aimed at the head (a hit declared `atHead`) cannot land, and `whenHeadMissed(attacker)` runs when one was tried in reach: the dribbler answers with the ball. `whenStruck` runs as a hit lands, before the reaction to it (the granny's purse comes nearer). `drawnPose(shown)` gives another drawing for the pose the rules show, for something only the eye should notice: the granny is empty-handed while her purse flies.

A verb returns nothing, or a flag, unless it says that it yields a signal.

_Show and move_

- `presentFrame(frame)`: show a frame's pose for its hold and set its speed and height; yields a signal.
- `presentFrames(frames)`: `yield*` it to show a list of frames, one after the other.
- `playSteps(steps, hit?)`: `yield*` it to show each step after its shift, striking after each pose when given a hit.
- `nudge(distance)`: shift the unit along its heading just before the next frame (positive is forward).
- `face(toward)`: turn the unit; each way of turning chooses the side (toward or away from its heading, the attacker, the partner, or fixed left); `Turn` in [`facing.ts`](../src/units/facing.ts) documents them.
- `turnOnTheSpot(toward)`: turn like `face`, but leave the unit's origin where it is. `face` keeps the pose's anchor still, which walks a unit off when it turns to and fro, as in a swing. The drawing snaps to the new side without easing.
- `appearAt({ x, y, facing })`: put the unit somewhere, facing a way. It is seen there at once, so the rules measure it there before a picture has shown it; a unit that comes in and the thing `launch` throws are placed with it.

_Act on others and on the world_

- `receiveHit(attacker, hit, origin?)` handles an accepted hit and requests the victim's reaction before the new partner is assigned.
- `receiveSignal(sender, signal)` requests a reaction and links the listener to the sender.
- `strike(hit, origin?)` tests reach from the unit or a weapon and returns whether the hit landed. The fighter remains the attacker.
- `launch(move)` asks the playfield to place a linked prop or effect and returns `false` if it cannot fit.
- `broadcast(signal)`: send a signal to every other unit on screen.
- `loseStamina(damage)`: take health from this unit, never below zero.
- `isStaminaDepleted()`: whether its health is gone.
- `award(points)`: add to the player's score.
- `sound(sound, reason)`: play a sound (`src/sounds/`, or your own). It mixes over the music and every other sound; asking again for a cue that is still sounding adds another beside it. The `reason` is a few words for whoever looks into what plays.
- `endFightCloudSound()`: stop the sound of the fight cloud, which plays on until the hold is over.
- `changeSize(request)`: borrow another size (`{ size }`, with the place to try first as `prefer`), or give it back with `'previous'`; returns `false` when the street has no room for it.
- `alignPartnerAnchor(pose)`: line this unit up with the partner that holds or pushes it.
- `followPartner()`: after lining up, move as far as the partner has since its blow.
- `takePartner(other)`: record that this unit is linked to `other` (its attacker, thrower or last broadcaster, or the player). Every write of a link goes through it; Shorty overrides it to keep its encounter count.
- `becomePartnerOf(other)`: make this unit the partner of the one it struck or threw, which then knows the action that did it; `strike` and `launch` do it for you.
- `setPlayerAttackerHeading()`: make the player react as if hit from this unit's side.

_Decide and react_

- `select(behavior, label, policy)`: build the action a hook returns. The label names it; give each action its own.
- `stopReaction(phase)` cancels all choices in that phase.
- `react(phase, { when, play, setAside? }, …)`: install a [reaction](#reacting); keep `when` free of side effects. `setAside: true` keeps the action it interrupts, so that `resume()` can carry on with it.
- `setInterruption(interruption)`: from this point of the action on, what may interrupt it: anything (`Interruption.ByAnything`, how every action begins), hits only (`ByHitsOnly`) or nothing (`ByNothing`).
- `leaveAtScreenEdge(exit?)`: the reaction that runs `exit` (if none is given, `vanish()`: the unit is gone) once the unit is in the band at the edge of the screen. It uses `roamFreely()` (nothing keeps the unit inside the field any more) and `isInExitBand()` (whether it stands in that band), which a walk-off of your own uses too. `restoreAssetAndRefresh()` lands, gives back a borrowed size and refreshes: what `whenDead` and `whenTimedOut` do unless an enemy says otherwise.
- `chance(percent)`: true in that many rolls of a hundred, from the injected random draw (never `Math.random`); odds are written as percent.
  The draw has 200 values, so odds come in half percents (`chance(44.5)`); a chance of 0 or less never happens and 100 or more always does. It is one request for a draw whatever the odds.
- `partnerCommandMatches()`: whether the partner is still doing the action this one was partnered with.
- `countedPasses(passes)`: the passes of a stretch that repeats a count of times, local to that place of the action, so it survives a suspension and a resume: `const barks = actor.countedPasses(move.barks); do { ... } while (barks.another());`. A counted stretch runs at least two passes, so fewer than two is an error.
- `carriedCountLeft(passes)`: not for a new enemy. It is the one counter per unit that the moves of the granny, the gorilla and Shorty hand on from one stretch to the next.

_End the action_

- `refresh()`: end this action and let selection start the next one; yields a signal.
- `resume()`: go back to an action that was set aside and carry on where it left off; yields a signal.
- `remove()` leaves the street, releases the unit’s place and yields a signal.
- `setAsideAction()`: keep the current action so a reaction may interrupt it and `resume()` it later (a side effect, so it is a call of its own, never a `react` test).

`Enemy` (`src/units/enemies/enemy.ts`) adds what any enemy asks before it chooses, besides its attributes: `horizontalPlayerDistance()` (how far the player is along the street, in world units). `Fighter` (`src/units/enemies/fighter.ts`) adds what an enemy that fights asks, `tooHeavyToLift()`, `isPlayerWithinStageReach()`, `isPlayerWithinMarginalReach()`, `isBeyondEntryLimit()` and `isInView()` (its whole body is on the screen, so words over its head can be read), and the answers to blows with what they use: `payBlow(price)` (what a blow costs it in stamina and earns the player in score, one price for both; the shared prices are the game's, in `src/parameters.ts`), `reaction(behavior, label, policy?)` (a selection that nothing may interrupt), `whenHoldEnds(hold)` (the reaction that ends a hold: it runs the hold's finish when the linked attack's state ends it, or its recover when it has seen the attacker move on), `partnerActionActive()`, `roamAndReturn()` and `keepInsideStreet()` (what the screen edge does to the unit). `Projectile` (`src/units/projectiles/projectile.ts`), the base of what an enemy throws or swings, adds the flights: `flyFromStart`, `flyUntilHit`, and for one that drops at random as it flies `chooseRandomHeightPhase`, `applyRandomHeightOffsetAndResetMotionPhase`, `isAboveHighRowLimit` and `copyPartnerMovementFacing`.

Everything a unit may use of the game is `actor.game` ([`units/index.ts`](../src/units/index.ts)). A unit knows nothing of the keyboard, the status panel or the session: the game turns the buttons held into an order for the player (`actor.game.orders`, made in [`player.ts`](../src/units/player.ts)), the street and the score are `actor.game.play`, and a move delivers a blow with `actor.strike(hit)`.

## Names of your own

A kind is a name you declare. For a new impact, signal or way of entering, add the name to the list it belongs to, so that a misspelt one does not compile:

```ts
declare module 'badstr/units/action.js' {
  interface FamilyBehaviors {
    tumble: true;
  }
}
```

The impacts are `FamilyImpacts` in [`units/impact.ts`](../src/units/impact.ts), the signals `FamilySignals` in [`units/signal.ts`](../src/units/signal.ts); the module to declare is `badstr/units/…`.

An impact of your own is answered only by enemies whose `answerToImpact` knows it.

## Testing

[`tests/adapters/play-stage.mjs`](../tests/adapters/play-stage.mjs) plays the real game without a page:

```js
const streets = [promenadeStreet(stomper)];
const stage = startStreet({ streets, streetIndex: 0 });
stage.until(() => stage.present(stomper.name));

stage.update(60); // play 60 frames
stage.blow('stomper', Impact.Low); // a blow reached it
stage.timeout('stomper'); // its time ran out
stage.until(() => !stage.present('stomper')); // frames it took, or null after 600
```

Assert on what the game shows: `stage.first(kind).health`, `.x`, `.shownPose?.image`, `stage.player.health`. Every draw is 0 unless you pass `random`. `traceMove` ([`move-trace.mjs`](../tests/adapters/move-trace.mjs)) lists where a unit is at each update, which shows a jump's arc.

## A page of your own

[`examples/lurker/page.ts`](../examples/lurker/page.ts) is a game with one more enemy and its street, in a page beside the shipped one:

```sh
npm run build
node tools/build/build-page.mjs examples/lurker/page.ts dist/lurker-page.js
npm start       # then open /dist/lurker-page.html
```

The [page](../examples/lurker/page.ts) selects the campaign. The [street](../examples/lurker/street.ts) names the Lurker. The [unit](../examples/lurker/lurker.ts) imports its pictures and defines its moves, sound and pebble.

## Rules

- Read another unit again after each yield; do not keep what it was.
- Turn with `face(...)`. Never write `state.facing` or `state.direction`.
- Keep a move's progress in its own variables: a move that was set aside carries on with them.
- Chance comes from `actor.chance(percent)`, never from `Math.random`. Moving a draw or a sound to another moment changes how a shipped enemy plays from the same random draws.
- Link units with `takePartner`, never by writing `linked`.
- For a shipped enemy, check [movement and attacks](verifying-gameplay.md) in both directions. Add cases for the new target, incoming hits, launches and departures. Run `npm run test:gameplay`.
