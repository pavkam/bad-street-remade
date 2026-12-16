# Authoring an enemy

An enemy is data (sprite poses, moves, hits, a spawn preset) plus one behaviour class. Nothing in the
engine, renderer or entity pool changes. Two tests are the worked examples, and every snippet below is
from the real code or from them:

- [`tests/synthetic-enemy.test.mjs`](../tests/synthetic-enemy.test.mjs): a "brawler" that reuses the
  mafioso's sprites, walks at the player, strikes once with a new hit and leaves (component level).
- [`tests/authoring-trial.test.mjs`](../tests/authoring-trial.test.mjs): a "charger" family on the
  mafioso's poses, and a one-enemy street that spawns it, played through `BadstrGame` itself.

Two families are written out in `examples/`: the Stomper ([`stomper.ts`](../examples/stomper/stomper.ts), 54 lines:
five pictures, two moves, one hit and one sound of its own, put on the promenade street and played by
[`tests/stomper-enemy.test.mjs`](../tests/stomper-enemy.test.mjs)) is the smallest whole one; the Lurker
([`lurker.ts`](../examples/lurker/lurker.ts)) adds a thrown thing, its own start and a page. Read the Stomper
first: what follows says what each part of it is.

## Terms

- **Entity and slot.** What the game draws and updates is an entity in one of **five slots**
  (`ENTITY_CAPACITY` in `src/game/entities/pool.ts`); slot 0 is the player. The five are all there is:
  the player, the enemies on screen and the things they throw (a blade, a purse, a bubble) share them, so a
  scenario can only have four others alive at once, and a spawn that finds no free slot waits (see the streets guide).
- **Kind.** The name of an entity's class of thing (`EntityKind`: `'mafioso'`, `'granny'`, a blade, ...). `Entity.role` holds it, undefined for a free slot.
- **Family.** What a game registers: the kinds, spawn presets and hits that belong together (`ActorFamily`).
- **Preset.** A named way to appear: a kind, its starting health and where it enters (`ActorSpawn`).
  A scenario's **cast** (`EnemyCast`) names the presets it may use, one per **entry** side (`right`, `left`).
- **Hit.** A named attack reach and effect (`InteractionDefinition`).
- **Units.** Distance is in world units (`src/game/entities/coordinates.ts`; x runs 0..511 and wraps, y 0..255; two units to a shipped bitmap pixel): positions, a pose's anchor, hurt box and picture measures, a hit's `near`/`far`, `horizontalPlayerDistance()`, a street's `enemyReach`, a step's `speed` (units per update; the mafioso walks at 3.75, the charger at 7). Time is in updates (fifty a second) for `hold`, and in seconds for an enemy's `timeoutSeconds` and a street's `timeLimitSeconds` (`src/game/units.ts`).

## Where a family of your own lives

Nothing of a family of your own is added to the shipped folders. By the example of the Stomper and the Lurker:

```text
examples/<name>/<name>.ts          export const <name> = enemy({ ... }): the declaration, the actor class inside it
examples/<name>/street.ts          a street that takes the family's cast (the streets guide)
examples/<name>/pictures/<folder>/*.png   one picture per file, the folder is the sheet's name
examples/<name>/sounds/*.score             one file per cue of its own, and optionally instruments.patches
tests/<name>-enemy.test.mjs            readPictureFolder + readSoundFolder, <name>.family(pictures, sounds), play it
```

An enemy is one `enemy({ ... })` from `src/enemy.ts` (the one import an author needs), which also gives `step`, `Impact`, `ActorSize`,
`SoundCueId`, `CombatantActor` and `ActorSequence`: everything the Stomper writes. The declaration states the name
(the kind, the folder of its pictures, the name of its spawn and the prefix of its cues), the poses, where
it enters with what health, its hits and its cues. Its class is made by `actor: ({ poses, hits, sounds }) => class`
once the pictures are read (the sheet reads the size of each bitmap), so the moves, which are data that names
poses, stand inside it; the three are typed by what the declaration says, and a name it does not have
(`poses.Stnad`, `hits.stmop`) does not compile (`examples/stomper/typos.check.ts`). A street takes `stomper.cast` and
the game `stomper.family(pictures, sounds)`. An actor with one way of entering writes `*begin()`; several are
`starts`, by name. An enemy that states no `size` is an `Ordinary` figure (a picture wider than its size holds stops the build, naming it); a `companion` always states its size. A small enemy writes its poses in the declaration; a larger one keeps them in its own `poses.ts`
and hands the sheet over (`poses: sheet`), and what else an enemy makes while it fights (a blade, a purse) is
a `companion({ name, size, poses, health, actor })` in `companions`.

## Imports

An enemy imports from `src/enemy.ts` alone (it also gives `Interruption`, `EffectActor`, `standardWalk`, `standardExit`, `fourFrameExit`, the `ENTER_*` entries, `EntityKind` and `Facing`), and a test of it from `src/enemy-testing.ts` (`FAMILIES`, `checkFamilies`, `GameComponents`, `BadstrGame`). The sources of the rest are listed below; tests import the same modules from the built `dist/` tree, and code in `src/` imports them relatively:

| Name                                                                                                                                                                                                                      | Module                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `enemy`, `companion`, `step`, `Impact`, `ActorSize`, `SoundCueId`, `CombatantActor`, `ActorSequence` (the one import of an enemy; more for a larger one: `ProjectileActor`, `SpawnBehavior`, `ActionSelection`, `Starts`) | `src/enemy.ts`                                                   |
| `FAMILIES`, `ActorFamily`                                                                                                                                                                                                 | `src/game/actors/families.ts`                                    |
| `rolesOf`, `interactionsOf`, `sheetsOf` (the tables a list makes)                                                                                                                                                         | `src/game/actors/family-tables.ts`                               |
| `checkFamilies` (what is an error, and what its message says)                                                                                                                                                             | `src/game/actors/family-checks.ts`                               |
| `EffectActor` (the base of things that are not fighters: a projectile)                                                                                                                                                    | `src/game/actors/effect.ts`                                      |
| `ENTER_FROM_RIGHT`, `ENTER_FROM_LEFT`, `ENTER_AT_OWNER`, `ActorSpawn`, `EnemyCast`                                                                                                                                        | `src/game/actors/entry.ts`                                       |
| `ActorSequence` (what a behaviour generator returns), `Starts`                                                                                                                                                            | `src/game/actors/actor.ts`                                       |
| `poseSheet`, `ReactionRole`                                                                                                                                                                                               | `src/game/actors/shared/pose-sheet.ts`                           |
| `SoundCueId`                                                                                                                                                                                                              | `src/game/audio/sound-cues.ts`                                   |
| `BuiltSounds` (the compiled sound folder)                                                                                                                                                                                 | `src/game/audio/cue-book.ts`                                     |
| `requiredNamed`                                                                                                                                                                                                           | `src/game/required.ts`                                           |
| `IndexedBitmap`, `pictureRecord` (the page's pictures as a record)                                                                                                                                                        | `src/resources.ts`                                               |
| `readPictureFolder`, `readSoundFolder` (Node: tests)                                                                                                                                                                      | `tools/build/picture-folder.mjs`, `tools/build/sound-folder.mjs` |
| `ActorSize`                                                                                                                                                                                                               | `src/game/entities/actor-size.ts`                                |
| `StreetRoom` (who may stand on the street)                                                                                                                                                                                | `src/game/streets/street-room.ts`                                |
| `CombatantActor`                                                                                                                                                                                                          | `src/game/actors/combatant.ts`                                   |
| `Impact`, `SpawnBehavior`, `ActionSelection`                                                                                                                                                                              | `src/game/actors/action.ts`                                      |
| `Interruption`                                                                                                                                                                                                            | `src/game/entities/pool.ts`                                      |
| `standardWalk`, `standardExit`, `fourFrameExit`                                                                                                                                                                           | `src/game/actors/combat/locomotion.ts`                           |
| `step`                                                                                                                                                                                                                    | `src/game/actors/shared/frames.ts`                               |
| `EntityKind`                                                                                                                                                                                                              | `src/game/actors/kinds.ts`                                       |
| `Facing`                                                                                                                                                                                                                  | `src/game/entities/motion-rules.ts`                              |
| `ENTITY_CAPACITY`                                                                                                                                                                                                         | `src/game/entities/pool.ts`                                      |
| `GameComponents`                                                                                                                                                                                                          | `src/game/components.ts`                                         |
| `BadstrGame`, `GameEnvironment`                                                                                                                                                                                           | `src/game/controller.ts`                                         |

**Lint.** Code in `src/` is held to `npm run verify`'s ESLint: every function and method states its return type (a behaviour generator returns `ActorSequence`, `initialBehavior` and the responses `ActionSelection`), every `if`/`for` has braces, a blank line stands between a block and the statement after it, and imports are type-only where they are only types, their named members sorted inside the braces. `npx eslint --fix` mends the blank lines and the sorting; for the rest it names the rule.

## Files an enemy touches

This is where the shipped enemies live. A family of your own touches none of these files (see "Where a family of your own lives").

| What                                             | File                                                                                                                                                                | Kind             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Pictures, anchors, hit areas                     | `src/game/actors/<family>/poses.ts` (assembled in `src/game/actors/sheets.ts`)                                                                                      | authored content |
| Moves (timed poses, sounds, scores)              | `src/game/actors/<family>/moves.ts`; shared reactions in `src/game/actors/shared/` (`combat-moves.ts`, `movement-moves.ts`, `effect-moves.ts`, `recovery-moves.ts`) | authored content |
| Where it enters, its health, its hits, its kinds | `src/game/actors/<family>/<family>.ts`: its `enemy({ ... })`, listed in `src/game/actors/families.ts`                                                               | authored content |
| How much of the street it needs                  | `src/game/entities/actor-size.ts`, `size` in its `enemy({ ... })`                                                                                                   | engine rule      |
| What its attacks hit                             | `src/game/actors/interactions.ts`                                                                                                                                   | engine rule      |
| Its behaviour                                    | `src/game/actors/<family>/actor.ts`, named in `actor` of its `enemy({ ... })`                                                                                       | code             |

## Tuning an enemy

What an enemy decides by chance, and how many laps it patrols, is written in `GameParameters.enemies.<family>` (`src/game/parameters.ts`, next to every other tunable) as one object grouped by the move it governs (see `mafioso` there), never as a number in the actor's code. Odds are percent: `this.chance(45)` is true in 45 rolls of a hundred, and the doc of each field says what happens when it is.

What every fighter shares (the health and score of each hit reaction, the skid and fall arcs, the jump's momentum) is in `src/game/parameters.ts`, pinned by `tests/parameters.test.mjs`. The shared repeat counter `carriedCountLeft(passes)` takes the true number of passes.

## 1. Poses

A sprite sheet is `poseSheet(folder, poses)` (defined in `src/game/actors/shared/pose-sheet.ts`), authored in the family's `poses.ts` under `src/game/actors/<family>/` and assembled into `actorPoses` by `src/game/actors/sheets.ts`. A pose states its body and its `bearing`; the drawn width and height are the bitmap's, read at build, so a declaration gives them only where the verified value differs. Each pose name is also its
bitmap (`WalkWide` is `mafioso/walk-wide.png`). A sheet states no order and nothing counts poses: a pose is
its name. (The numbers the DOS recordings hold for poses are a table of the tests,
`tests/adapters/recorded/pose-order.mjs`.) Each pose carries three pieces of geometry (`PoseGeometry`):

All of it is in world units, whatever resolution the pictures are drawn at.

- `anchor`: units from the picture's left edge to the actor's origin when facing right. Facing left
  mirrors the picture around the origin.
- `hurt`: where the pose can be hit: `near` to `far` along the facing, `floor` to `ceiling` above the ground.
- `drawn`: the picture's extent (`bearing`, `width`, `bottomInset`, `height`), used to place it and to
  repaint what it covered. The width and height are the bitmap's, scaled by the sheet's `artScale`; the data
  states both because the pose tables are built before any bitmap is decoded, and
  `tests/actor-poses.test.mjs` fails if a number disagrees with its bitmap (a pose that draws nothing has no picture, `picture: null`, and nothing to compare; six verified
  heights differ, all listed there).

A sheet states the resolution of its pictures once, as the `artScale` option of `poseSheet`
(`poseSheet(folder, poses, reactions, { pictures, artScale: 2 })`): a whole number, 1 by default.
1 is the resolution of the shipped pictures (one bitmap pixel for two world units each way), 2 is
a picture drawn twice as large (one pixel for one unit), 4 four times. The sheet derives the width
and height from the bitmap's size (a size that is not a whole number of units is refused), and the
authored numbers stay the same whatever the scale: `tests/hopper-enemy.test.mjs` plays the Hopper from
its pictures drawn at 2x (`tests/assets/hopper-2x`) and gets the same game, update by update. The
renderer draws artScale 1 only for now: the game refuses a family with another when it is built, with an error that names the kind and the picture.

`poseSheet` turns each pose into one record, `{ image, anchor, hurt, drawn }`, in `actorPoses[kind].poses`.
A pose is an object: `sheet.poses.WalkWide` is the mafioso's, with its picture, anchor, hurt box and drawn size. A step shows exactly that object, wherever the actor's own sheet is.

A sheet that takes part in the shared hit reactions declares which of its poses plays each
`ReactionRole`, as the third argument of `poseSheet`. A new fighter states three poses in the option `fighter: { stand, hurt, fallen }` and only the roles that differ (the Stomper: `{ walkSecond: 'Walk' }`); the rest follow (`stance` and the steps of the walk are `stand`; `recoil`, `reel`, `head` and `flinch` are `hurt`; `grounded` is `fallen`). A shipped sheet states all of them. A fighter (a `CombatantActor`) needs eight: `stance`,
`walkSecond`, `walkThird`, `recoil`, `grounded`, `reel`, `head` and `flinch` (several roles may name the same pose);
`walkFourth` only when its walk has four poses; the other roles belong to thrown things, the scalper and the
motorcyclist (`ReactionRole` in `pose-sheet.ts`). The shared moves name the role and `poseOf`
resolves it on the actor's own sheet (`tests/reaction-slots.test.mjs` lists them per sheet). A step shows a
pose (`poses.WalkWide`), or a role (`'recoil'`), which is the pose the actor's own sheet gives that part; a pose of another sheet is simply that sheet's pose (the fight cloud drawings are on a shared sheet in `sheets.ts`, `sharedSheets`). A sheet that does not use the shared reactions declares none. A new enemy that reuses an existing sheet inherits all of it by naming the kind whose sheet it wears (`sheet: EntityKind.Mafioso` in its `kinds` entry), which gives it that sheet's poses and reaction poses.

A role (`EntityRoleDefinition`) is `{ size, sheet }`: the size that decides how much of the street it needs and how far it hangs above the street row (`hangsAbove`, in `src/game/entities/actor-size.ts`), and the kind whose sheet it wears.

### Bringing your own pictures

A new enemy with new pictures brings its sheet and its bitmaps itself (`enemy({ poses })` builds the sheet from the drafts and the pictures `family(pictures)` is given; the snippet below is the same thing written out as an `ActorFamily`, which is what `enemy()` makes); nothing in `sheets.ts`, `resources.ts` or the sprite budget is edited. The Stomper's five pictures are `examples/stomper/pictures/stomper/{stand,walk,stomp,hurt}.bmp` and `down.png`, and its sheet names five poses for the eight roles (`Hurt` is `recoil`, `reel`, `head` and `flinch`). A pose may be `{}`: its origin is then the middle of its picture (the feet are under it) and it can be hit anywhere on the picture, which is cropped to the figure. State `anchor` or `hurt` only where the figure differs, as `{ anchor: 20, hurt: { near: 8, far: 30, floor: 24, ceiling: 80 } }` for a 40-unit-wide figure whose body is a little narrower and lower than its picture; a pose that draws nothing states both. From [`tests/hopper-enemy.test.mjs`](../tests/hopper-enemy.test.mjs), with the bitmaps in a folder of the family's own (`tests/assets/hopper/hopper/*.bmp`, `tests/assets/hopper/spark/*.bmp`, the test art the Hopper is drawn from):

```js
const pictures = await readPictureFolder('tests/assets/hopper'); // tools/build/picture-folder.mjs: every .png below it, decoded, by name ('hopper/stand')
const hopperSheet = poseSheet('hopper', { StepWide: { anchor: 10, hurt: BODY }, Stand: { ... }, /* ... */ }, { stance: 'StepWide', /* ... */ }, { pictures });

const HOPPER = {
  kinds: { hopper: { actor: HopperActor, size: ActorSize.Ordinary, poses: hopperSheet } },
  spawns: { ... },
  pictures, // exactly the bitmaps its poses name
};
```

- `poseSheet(folder, poses, reactions, { pictures })` reads the width and height of each pose's bitmap from the decoded `pictures`, so `drawn` is the bitmap's; `folder` and the pose name give the file (`StepWide` in the folder `hopper` is the file `step-wide.png`, kebab-case, and its picture is named `hopper` + `/` + that). Two poses may share a picture (`picture: 'Hurt'`), and a frame that draws nothing is `picture: NO_PICTURE` (conventionally named `Hidden`) and has no bitmap.
- A kind has `poses` (its own sheet) **or** `sheet` (the name of the kind whose sheet it wears), never both. The shipped sheets keep their kinds and are the same objects in every game.
- A sheet that the shared hit reactions and the standard exit play must declare the reaction roles (section 1): `stance`, `walkSecond`, `walkThird`, `recoil`, `grounded`, `reel`, `head`, `flinch`. A fighter whose sheet lacks `stance`, `walkSecond`, `walkThird`, `recoil`, `grounded` or `reel` is refused when the game is built, naming them (`checkFamilies`); `head` and `flinch` are not checked (the fatty's and the gorilla's sheets have none), so a kind that lacks one of them fails by name when that reaction runs.
- The family's `pictures` are exactly the bitmaps its own sheets name. A pose whose picture is missing, a picture no pose names and a picture named like a shipped one are errors that name the sheet and the file when the game is built (`checkFamilies`).
- A picture is a `.png` of the pose's picture name (`down.png` draws the pose `Down`), in the format [assets/README.md](../assets/README.md) describes: an 8-bit indexed PNG in the game's palette, index 255 transparent.
  **Crop every picture to its opaque pixels**: they touch all four edges, because the picture's size is its bitmap's
  (section 1, "What the bitmaps can and cannot tell"). One pixel is two world units, so the 40 x 76 unit Stomper is a
  20 x 38 pixel picture. A picture wider than the size of its kind (`Ordinary` holds 48 units, 24 pixels; the
  shipped figures of that size are at most 84 units tall) is an error that names the picture, its width and the limit.
- In Node (a test), `readPictureFolder(directory)` gives the decoded bitmaps. In the page see [A page of your own](#a-page-of-your-own) below: one command bundles it.

### Bringing your own sounds

A family can bring cues of its own: a folder of `.score` files (the notation of [assets/music/README.md](../assets/music/README.md)), one cue per file, named like the file, and an optional `instruments.patches` beside them with instruments of its own (a name no shipped patch has). Where each cue belongs in the order of cues is stated by the family, as the shipped cue it sounds like; a cue is equal to that cue, so it does not interrupt it and is not interrupted by it, and every stronger cue wins over it and every weaker one gives way (`CUES_WEAKEST_FIRST` in `sound-cues.ts`). From [`examples/lurker/lurker.ts`](../examples/lurker/lurker.ts), whose sound is [`examples/lurker/sounds/lurker-pounce.score`](../examples/lurker/sounds/lurker-pounce.score):

```ts
sounds: { pounce: { like: SoundCueId.Jump } }, // the score is lurker-pounce.score; the actor plays it as sounds.pounce
```

The smallest cue is [`examples/stomper/sounds/stomper-thud.score`](../examples/stomper/sounds/stomper-thud.score), 8 lines: `cue stomper-thud`, one phrase of notes (a note lasts any whole number of steps: `C2/3` is three), and one track that plays it and stops (a cue has three voices; the ones a file does not write are silent, and the speaker plays only the first and the third). A phrase needs no `@instrument` (the cue then plays with no glide or vibrato); the shipped instruments are in `assets/music/instruments.patches`, and the notation is the one of [assets/music/README.md](../assets/music/README.md). A move or behaviour asks for the cue as for any cue: `this.sound('lurker-pounce')`. `checkFamilies` stops on a cue named like a shipped one or another family's, on a score whose name is not the cue's, on a `like` that is not a shipped cue and on an instrument that takes a shipped one's name. In Node (a test) `readSoundFolder(directory)` (`tools/build/sound-folder.mjs`) compiles the folder; in the page it is `import sounds from 'badstr:sounds:<name>'`, compiled when the page is built. The shipped cues, their order and their scores do not change (`tests/family-sounds.test.mjs`).

### A page of your own

A family, its pictures and its sounds reach the real page through a page entry of their own, not through the shipped one. [`examples/lurker/page.ts`](../examples/lurker/page.ts) is the whole recipe, tried in a browser (`tests/browser-e2e/lurker-page.spec.mjs`):

```ts
import pictures from 'badstr:pictures:lurker'; // every bitmap below the folder, decoded at bundling
import sounds from 'badstr:sounds:lurker'; // every score file in its folder, compiled at bundling
import { BrowserGame } from '../../game.js';

const lurkers = lurker.family(pictureRecord(pictures), sounds); // pictureRecord: src/resources.ts

export class LurkerGame extends BrowserGame {
  override readonly families = [...FAMILIES, lurkers];
  override readonly streets = [lurkerStreet(lurker, 1, 2), ...rest];
}

export function start(): LurkerGame {
  return LurkerGame.fromDocument();
}
```

```sh
npm run build   # first: dist/ and the generated modules the bundler reads
node tools/build/build-page.mjs examples/lurker/page.ts dist/lurker-page.js lurker=examples/lurker/pictures sounds:lurker=examples/lurker/sounds
npm start       # then open /dist/lurker-page.html
```

`build-page.mjs` takes the entry, the output and each `name=folder`; it writes the bundle and a page beside it
(the output's name with `.html`: the shipped `index.html` with its script calling your `start()`). `streets` and
`families` are the two members of `GameEnvironment` a game fills in; both are the original's when absent. A
picture that is damaged or has the wrong palette stops the bundling with its file name and what is wrong.
The shipped page (`npm run build`) does not change. The Lurker's street takes the first street's place here
only so that the menu starts in it; a game that wants it later keeps the original ten and reaches it through
`nextId`.

### Size and entry positions

A kind's `size` says how much of the street it needs. The street has room for two: every actor that uses the room stands in one of two places (the first or the second) for as long as it exists, and a spawn asks the street (`StreetRoom`, `src/game/entities/actor-size.ts`) whether there is room for its size and where.

The sizes a kind can choose (`ActorSize`):

- `Ordinary`: the ordinary enemy sprite, one place (the mafioso, granny, gorilla, bulldog, karate guy, fatty and the Lurker use it; the street gives the second place when the first is taken).
- `Tall`: a tall, narrow sprite, one place and the top row above it (the basket baller).
- `Bubble`: a wide picture across the top of the street, no place of its own (the speech bubble). It gives way to anything that needs the top row.
- `Wide`: the wide picture of a transformed actor in its fight cloud (the shared reactions use it; a kind does not choose it).
- `BothPlaces`: both places and the whole top row; nothing else can be drawn with it (the motorcyclist).
- `Player`: the player's own sprite, held by at most one actor.
- `Prop`: any thrown or attached thing (blade, purse, hands, arm, banana, ball, bomb, heart); one at a time, whatever kind.

An entry says where an actor first stands and which way it faces (`src/game/actors/entry.ts`): `ENTER_FROM_RIGHT` just past the street's right edge facing left, `ENTER_FROM_LEFT` just past the left edge facing right, `ENTER_AT_OWNER` for a thrown or attached thing, whose place is its owner's plus the `LaunchedSpawn` offset; `enterFacingLeftAt(x)` and `enterFacingRightAt(x)` for a fixed place.

### What the sizes decide

The original shared a buffer of sprite tiles between the enemies on screen, two halves with an upper and a lower part each; the game keeps what play reads of it as these rules, in sizes and places:

- **At most two enemies at once.** `MAX_ROOM_HOLDERS` (original routine `0000:1297`, which counts the shared holders at DS:7602 and refuses when it finds two) is tested before the slots. The speech bubble counts as one.
- **Which two fit.** The ordinary enemy takes one place, the tall one a place and the top row above it, the bubble and the transformed actor's wide picture the top row of both places, the motorcyclist everything. The first place is tried first, then the second, and a request to come back (after a swap) asks for the place it had. So any two ordinary or tall enemies fit; the motorcyclist fits only alone; a bubble gives way to a tall enemy.
- **Waiting or dropped, per size.** Each size says what a refused request does and why (`whenDenied` in `SIZE_MEASURES`, with the reason beside it). An ordinary or tall enemy that arrives with no room is dropped: the encounter goes on without it. In the recorded plays this happens 36 times, every one while the motorcyclist holds the street (28 ordinary, 8 tall). The motorcyclist, a bubble, a transformed actor's wide picture and a prop wait and ask again on the next update.
- **Props and the player** are held by one actor each, whatever the kind.
- **Swaps.** A move that changes an actor's size (the gorilla's leap, a lift, the fight cloud) asks for the other size by the same rules and does without it when refused; in the recorded plays only the gorilla is ever refused, beside a karate guy's fire blast or another tall gorilla.
- **Where an enemy stands vertically** (how far above the street row each size hangs: `hangsAbove`) and **the widths** used to mirror a pose and hold a linked enemy.

The browser draws each pose from its own bitmap. An author chooses one of the named sizes by the size of the figure and whom it may share the screen with, and never places a rectangle. The shipped ones, by the size of the picture in world units:

| Size             | Width it is laid out for | Fits                                                                                         | Who may share the street                            |
| ---------------- | ------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `Ordinary`       | 48                       | An ordinary figure, up to 48 wide and, as the shipped enemies are, 84 tall (the Lurker too). | Two of them, or one with a tall one.                |
| `Tall`           | 48                       | A narrow figure that stands the height of the field (the basket baller).                     | The same, two at most.                              |
| `Bubble`, `Wide` | 96                       | A wide, low-hanging picture across the top (the speech bubble).                              | Beside walkers; a bubble gives way to a tall enemy. |
| `BothPlaces`     | 96                       | A figure of the whole field (the motorcyclist).                                              | Nothing else.                                       |
| `Player`         | 72                       | The player's own pictures.                                                                   | One holder.                                         |
| `Prop`           | 24                       | A thrown or held thing up to about 24 wide (the pebble is 16).                               | One prop at a time, of any kind.                    |

A picture wider than the size of its kind is refused when the family is checked (`checkFamilies`, with the picture's name): choose the size by the table. A size no row gives (an enemy wider than `Ordinary`) would be a new size, which is a design decision about who may share the screen.

## 2. Moves

Units, stated once (`src/game/units.ts`): distances are world units (a scene column is two); `hold` is in game updates (fifty a second); `speed` is world units per update; `shift` and `shiftBefore` are in world units, and up is positive wherever a height is written (`shift`, a hit's `height`, a hurt box, a spawn's `yOffset`). Times thought of in seconds (an enemy's `timeoutSeconds`) are written in seconds and must be a whole number of updates.

Pose anchors, hurt boxes and drawn sizes are world units too, whatever resolution the pictures are drawn at (section 1).

**The numbers of a move and a pose, in plain words.**

| Number                      | Unit                                                                             | What it does                                                                                                                                                                                                                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hold`                      | updates (50 a second; a frame is 3 updates, so 17 updates ≈ a third of a second) | How long the step's picture stays up. The sum of an action's holds is how long it takes.                                                                                                                                                                                                     |
| `speed`                     | world units per update, sideways                                                 | Set by the step that names it and kept by the steps after it until one sets another or says `stop`. 3 to 4 is a walk, 6 to 14 a rush or a thrown thing.                                                                                                                                      |
| `shift`                     | world units of height gained for that step (a negative number is a drop)         | It accumulates: an arc must come back to zero or end on `ground: true`.                                                                                                                                                                                                                      |
| `anchor`                    | world units from the picture's left edge                                         | Where the actor's origin is in the picture when it faces right; facing left mirrors around it. Put it under the feet.                                                                                                                                                                        |
| `hurt` `near`/`far`         | world units along the facing from the origin                                     | The body a hit can land on: `near` to `far` ahead (a negative `near` reaches behind).                                                                                                                                                                                                        |
| `hurt` `floor`/`ceiling`    | rows above the ground                                                            | The body's lowest and highest point: a standing figure `24` to `80`, one lying down `4` to `26`.                                                                                                                                                                                             |
| hit `height`, `near`, `far` | world units above the ground (up is positive), world units along the facing      | Where a strike reaches; it lands when it overlaps a `hurt` box (section 3).                                                                                                                                                                                                                  |
| `timeoutSeconds`            | seconds, in multiples of 0.32                                                    | An enemy's timer counts down once every 16 updates, so a time that is not a whole number of those steps (`0.32 s` = 16 of 50 updates) is refused with an error that says so (`GameParameters.entities.timeoutStepUpdates`). The shipped ones are 4.8, 6.4, 9.6, 12.8, 25.6 and 28.8 seconds. |
| `enemyReach` of the street  | world units                                                                      | How near the player must be before a shipped enemy acts on it (`isPlayerWithinStageReach()`; `isPlayerWithinMarginalReach()` adds 16). An enemy of your own may use it or its own distance (`horizontalPlayerDistance()`).                                                                   |

A move is a named list of steps. `step(pose, { hold, shift, ground, speed, stop })` shows a pose for `hold` updates (1 if omitted), raised by `shift`, dropped to ground level with `ground`, with the sideways speed set by `speed` or halted by `stop`; otherwise the actor keeps its speed. `playSteps(steps)` in `CombatantActor` plays a list of `ShiftedFrame`s. In the examples `poses` is the sheet's poses (`import { sheet } from '.../actors/mafioso/poses'; const poses = sheet.poses`), and `step` comes from `src/game/actors/shared/frames.ts`. A family with pictures of its own has no sheet at module level: it builds the sheet in its `make...` function and writes its moves there, after it (`const poses = sheet.poses; const MOVES = { walk: ..., stomp: ... }` in the Stomper). From
`src/game/actors/mafioso/moves.ts`:

```ts
export const MAFIOSO_MOVES = {
  walk: {
    stride: [
      step(poses.WalkWide, { hold: 2, ground: true, speed: 3.75 }),
      step(poses.WalkUpright, { hold: 2 }),
      step(poses.WalkStep, { hold: 2 }),
    ],
  },
  ...
```

A step with a nudge is a `ShiftedFrame { frame, shiftBefore? }`: `shiftBefore` shifts the actor along its
facing just before the pose shows (positive is forward). A move that throws something names it as a
`LaunchedSpawn` (`preset`, `behavior`, `xOffset`, `yOffset`, `inheritFacing`), as `bladeThrow` does. Sound
goes in the move too, as a cue (`SoundCueId`, `src/game/audio/sound-cues.ts`; a family's own: Bringing your own sounds), so the order of sound requests
is part of the authored move. Thresholds that the actor rolls against live in the move
(`declineThreshold: 110`), next to the poses they govern, and the behaviour method reads them.

Moves hold data. Decisions stay in the behaviour class.

### Jumping and other vertical motion

A jump is data too: a list of steps whose `shift` moves the actor up and down (see Units).

- `shift` is the height gained **for that step** (up is positive), and it accumulates: `shift: 14` then `8` puts the actor 22 above where it began. Nothing returns it, so an arc must end on the ground: either its shifts sum to zero (the Hopper's ascent `14, 8, 4, 2, 0` and descent `-2, -4, -8, -14`), or its last step says `ground: true`, which drops the actor to the ground line whatever it has accumulated (the gorilla's `LEAP_FLIGHT` ends its descent that way).
- `speed` is set by the step that names it and **persists** to the following steps until another step sets `speed` or says `stop`; a jump forward names it once at the take-off or on every step, as the Hopper does. A wind-up that must not slide says `stop: true`.
- `hold` is how many updates the step lasts; the arc's time is the sum of the holds, which is what the player can react to.
- While in the air an actor is hit where it is drawn, because hits read the pose and the row it shows. What can interrupt it is the action's `Interruption`. An action says itself when it may be broken: it starts out `ByAnything`, and the behaviour changes that, from its first line or in the middle of a move, with `setInterruption(interruption)`:
  - `Interruption.ByAnything` (the default): a hit's reaction replaces the action at once, and the `'interruptible'` reaction test runs between steps.
  - `Interruption.ByHitsOnly`: only a forced reaction replaces the action (a hit's `impactResponse`); the `'interruptible'` reaction test still runs.
  - `Interruption.ByNothing`: nothing replaces the action. A hit passes through the actor without landing (`geometry.ts`, `candidateAcceptsInteractionAction`), and a death waits until the lock is lifted (`action-cycle.ts`, `requestLifecycleAction`). Set it back to `ByAnything` when the arc ends.
- The gorilla's leap (`src/game/actors/gorilla/moves.ts`, `LEAP_FLIGHT`; `gorilla/actor.ts`, `leap` and `jumpAttack`) is the worked example: it locks the actor, swaps to a narrower size for the flight (`changeSize`, restored after the landing: see Size above), plays the ascent, the descent and a landing sound, and unlocks. A jump that needs none of that needs only the steps, as the Hopper's.

To see an arc, play the move alone and read the rows: `traceMove` in [`tests/adapters/move-trace.mjs`](../tests/adapters/move-trace.mjs) plays a cast for some updates and returns each update's `x`, `y`, pose and facing for one kind (the Hopper's test asserts on it).

## 3. Hits

A hit is what an attack reaches and does. A family declares it signed, in `hits` (section 6):

```ts
[BRAWLER_HIT]: { impact: Impact.Combination, height: 40, near: 24, far: 50, damage: 1 }
```

- Reach is in world units (see Terms) measured from the attacker, along the way it faces, from the anchor of its
  current drawing. `near` and `far` are the horizontal reach (positive is ahead; a negative `near`
  starts behind the anchor). `height` is the vertical reach above the ground position (up is positive, as a
  hurt box's `floor` and `ceiling` are). It is one height, or a range
  `{ top: 80, bottom: 20 }` that lands on any target whose hurt box it overlaps (one height is the
  range whose ends meet). Positions move on the rule grid of two world units (`RULE_GRID_UNITS`), so a
  horizontal boundary between two grid lines acts like the next grid line to the right: facing right a reach
  from 15 acts as from 16 and one to 51 as to 52, facing left (distances run leftwards) 15 acts as 14 and
  51 as 50. A family's hit whose `near` or `far` is odd is refused when the game is built (`checkFamilies`), naming it; write even distances (`tests/strike-ranges.test.mjs` pins what an odd one would do);
  heights may be any whole number. `tests/adapters/strike-probe.mjs` (`strikeWindow`,
  `approachLands`) shows where a hit lands on a pose and whether a walker at a given speed can
  step over its window; the attacker may be any entity, a thrown object included.
- Write the numbers signed, as above. `interactionsOf(families)` hands them on as the engine reads them (`InteractionDefinition`:
  the same signed world units; the sums they enter wrap where they are made, so `-10` and `502` are the same reach) and the shipped hits
  (`interactionsOf(FAMILIES)`) go through the same `interactionTable` in `src/game/actors/interactions.ts`.
- A behaviour strikes with `this.strike({ definition: BRAWLER_HIT })`: `definition` is the hit's name; an optional `contactAhead` says how far
  ahead of the striker the held target is lined up (where the fist or the foot meets it); `null` leaves the target where it is.
- The hit's name is its key in `interactionsOf(families)`; the struck actor remembers the hit that struck it.
  A family names its own (`'spark'`); a name two families both bring is an error.
- `impact` is the `Impact` the target is asked to do: the table below. `damage` is the health it costs the
  player (an enemy loses health inside its own reaction, below); a hit that costs none states no damage.
- The vertical reach must overlap the target's `hurt` box. The first version of the test used a
  mafioso-height strike that never connected; check the numbers against the pose you strike from.

**What each `Impact` asks of its target.** A `CombatantActor` answers each shipped impact with a shared
reaction on its own poses (the reaction roles of section 1). Most cost the enemy health and score inside the
reaction (`loseStamina`, `award`: the amounts are the reaction's, not the hit's; read the reaction for the number). The player
answers the shipped impacts only; an impact a family brings is for its own enemies to answer in
`impactResponse`.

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

Which impact a family picks for its hits is a choice of the reaction it wants to see; the shipped enemies' hits
(`src/game/actors/*/hits.ts`) show which they use for what. An impact the target does not react to
(`impactResponse` returns `undefined`) lets the hit pass through it.

## 4. Reaction slots

An actor holds at most two reactions, one per phase, installed with
`react(phase, test, { create })`:

```ts
this.react('interruptible', () => this.horizontalPlayerDistance() < 44, {
  create: () => this.lunge(),
});
```

- `'always'`: tested every update, even inside another action.
- `'interruptible'`: tested only between actions, so a strike in progress finishes first.

The test runs when the actor's action is prepared; when it holds, the action named by `create` replaces
the current one. `stopReaction(phase)` clears a slot. A new reaction in a phase replaces the old one.

## 5. A behaviour class

Extend `CombatantActor` (`src/game/actors/combatant.ts`, a family base of `Actor`) for anything that walks, strikes, is hit
and falls. It supplies the shared hit reactions (`impactResponse`), signal and death handling, health,
scoring and the linked-anchor helpers. You supply `starts`, the ways the enemy can enter, and override
`impactResponse`, `signalResponse` or `timeoutResponse` only where this enemy differs (a blow it is not moved by is named in `unanswered`). The shared walks, exits, removal and hit reactions are plain functions in `src/game/actors/combat/` that take the actor, so a subclass cannot override them: to change one, select your own behaviour in the response (the walk and exit are `standardWalk(this)` and `standardExit(this)`). From the test:

```js
const poses = sheet.poses;
const LUNGE = step(poses.WalkUpright, { hold: 2 });
const RECOVER = step(poses.WalkStep, { hold: 2 });

class BrawlerActor extends CombatantActor {
  starts = { [SpawnBehavior.Default]: () => this.approach() };

  *approach() {
    this.face('partner');
    this.react('interruptible', () => this.horizontalPlayerDistance() < 44, {
      create: () => this.lunge(),
    });
    for (;;) {
      for (const frame of MAFIOSO_MOVES.walk.stride) {
        yield this.presentFrame(frame);
      }
    }
  }

  *lunge() {
    yield this.presentFrame(LUNGE);
    this.strike({ definition: BRAWLER_HIT });
    yield this.presentFrame(RECOVER);
    yield this.remove();
  }
}
```

A behaviour is a generator. Effects (`presentFrame`, `strike`, `loseStamina`, `award`, `face`,
`alignPartnerAnchor`) are method calls, and the generator yields a scheduling signal: `presentFrame(frame)`
shows a pose for its hold, `refresh()` hands control back to action selection, `remove()` frees the
slot. A step that is called and not yielded does nothing, and a sequence that is called without `yield*` never runs: `npm run lint` reports both (`tools/eslint-rules/yield-script-steps.mjs`). `this.select(method, 'label', options)` builds an `ActionSelection`. The options are
`allowsLinkedFollowup` and `facingOnRefresh` (see section 9). Per-spawn variants come from
`SpawnBehavior`: `starts` lists them by name, and a start that needs a policy is `{ play, policy }` (`MafiosoActor.starts`). The action is recorded as `spawn:` and the name of the start (`spawn:default`, `spawn:fast-approach`).

Move decisions that depend on the player or on chance go through `this` helpers
(`horizontalPlayerDistance()`, in world units, and `chance(percent)`, whose odds are written in `GameParameters.enemies`). Never call `Math.random` in an actor (lint refuses it in `src/game` and the examples); the game
injects its random source and the replays rely on the order of draws.

### Throwing something

An enemy that throws names the thrown thing as a `LaunchedSpawn` (section 2) and calls `this.launch(launchedSpawn)` in its behaviour; it returns `false` when there is no free slot (see Terms) or the street has no room for the thrown thing, and the throw then does not happen, so branch on it as the mafioso does.

A thrown thing is its own kind with its own actor class, which runs by itself once spawned; `preset` is its spawn preset, and the existing ones are in `SpawnPreset` (`src/game/actors/kinds.ts`). Two behave differently, so pick by reading their class:

- `MafiosoBlade` is a short strike the mafioso puts `xOffset` units ahead of itself; it does not fly.
- `Basketball` (`src/game/actors/basket-baller/ball-actor.ts`) flies at its own speed and takes a random vertical offset from the game's random source each update, until it hits or rises above row 20. A test whose random source returns `0` therefore loses it above the street at once; use the real source or a recorded sequence when asserting that a ball reaches the player.

`xOffset` is in world units from the thrower's anchor and `yOffset` the same above it (up is positive), and `inheritFacing` gives the thrown thing the thrower's facing. A thrown thing flies on its own once spawned, so a new projectile is a kind of its own with a class of its own. The Hopper of [`tests/hopper-enemy.test.mjs`](../tests/hopper-enemy.test.mjs) throws a Spark:

```js
class SparkActor extends ProjectileActor {
  starts = { [SpawnBehavior.Default]: () => this.flyUntilHit(moves.spark) };
}

// moves.spark = { flight: step(pose, { speed: 14 }), hit: { definition, contactAhead: null }, hitCue, expireCue }
```

`ProjectileActor` (`src/game/actors/props/projectile-actor.ts`) is a thing thrown straight ahead, and the granny's purse and the invisible projectile are the same code.

It locks the action so nothing the player does redirects or stops it, shows `flight` each update (its `speed` is how fast it flies) until the `hit` lands, where it sounds `hitCue` and goes, and removes itself with `expireCue` when it reaches the screen edge; without that the Spark would fly on for ever.

`ProjectileActor` extends `EffectActor` (`src/game/actors/effect.ts`), the base for things that are not fighters. A projectile that flies another way (the ball's random height, the banana's alternating faces) extends `EffectActor` and writes its own loop.

The kind is registered as in section 6, with its own sheet (or a shipped kind's, `sheet: EntityKind.FlyingHeart`) and its size: a prop's size is `ActorSize.Prop`, **of which only one can be on screen at a time** (a bomb, a heart, a blade and every other prop share it), so a thrower whose projectile is still flying cannot throw a second one and `launch` returns `false`.

Its preset enters `ENTER_AT_OWNER`: the thrown thing is placed by the `xOffset` and `yOffset` of the `LaunchedSpawn`, not by an entry position. The spawn's `behavior` is one of the names in `SpawnBehavior` (`Default` is the plain one) or a name of the family's own, which its actor's `initialBehavior(mode)` reads.

### What `Actor` offers

All enemy families share one base class, `Actor` (`src/game/actors/actor.ts`), read top to bottom in two parts: the hooks a family writes and the verbs its moves call. It extends `ActorEngine` (`src/game/actors/actor-engine.ts`), the side with which the roster starts, runs and replaces the script. A family never calls or overrides the engine side.

**Hooks** (you write them; an enemy always writes `starts`, which `initialBehavior` reads):

- **Hooks:** `initialBehavior`, `impactResponse`, `signalResponse`, `deathResponse`, `timeoutResponse`, `whenDead`, `whenTimedOut`.

`starts` is what the enemy does when it appears: a record from the name of the start to the behaviour it plays (`{ [SpawnBehavior.Default]: () => this.approach() }`), or to `{ play, policy }` where the start brings a policy. `initialBehavior(mode)` reads it, and an enemy whose start depends on more than the name may override that instead. The other four answer a hit, a signal from another actor (a blast, a throw release), the loss of all stamina and the stage timer running out; each returns the action to take. `impactResponse` and `signalResponse` return nothing for what the actor does not react to: a blow of that kind passes through it, and a signal changes nothing.

**One complete override each.** An enemy that shrugs off its first blow and answers a timeout in its own way
(the tests/lurker-enemy.test.mjs enemy does this):

```ts
class LurkerActor extends CombatantActor {
  private blowsTaken = 0;

  override impactResponse(impact: Impact): ActionSelection | undefined {
    this.blowsTaken++;

    if (this.blowsTaken === 1) {
      // `reaction` selects a behaviour that nothing interrupts, as the shared hit reactions are.
      return this.reaction(() => this.staggered(), 'impact:first');
    }

    return super.impactResponse(impact); // the shared reaction of this impact, on this enemy's own poses
  }

  protected override *whenTimedOut(): ActorSequence {
    yield* this.burrowAway();
  }
}
```

`impactResponse(impact)` is called when a hit reached the actor, with the `Impact` of that hit. It returns an
`ActionSelection` the actor takes at once in place of what it was doing, or `undefined` for "this blow does
not touch me": the hit does not land on it at all (no damage, no reaction). `super` in a `CombatantActor`
holds the shared reaction of each shipped impact (`Knockdown` is the same as a timeout) and returns
`undefined` for an impact it does not know, so a family's own impact name needs its own answer. `timeoutResponse()`
takes no argument and always returns a selection; `super` walks off to the left and leaves. An enemy that only leaves another way (or dies another way) does not write the selection: it overrides `whenTimedOut()` (or `whenDead()`), a behaviour, and the label and the facing to the left are the engine's: `protected override *whenTimedOut(): ActorSequence { yield* fourFrameExit(this); }`. The label
of a selection you write yourself (`'impact:first'`) names the action: the actor compares it with the label of its `initialBehavior`
selection to tell whether it is still doing its first thing, so give each behaviour its own. The response only
chooses the reaction: a shared reaction takes health off inside itself, and one of your own takes none unless it
calls `loseStamina` (the Lurker's stagger costs nothing). A hit's `damage` is what it costs the player.

`unanswered` lists the impacts the shipped answers leave out for this enemy (`protected override readonly unanswered = [Impact.Lift]` is a gorilla that cannot be lifted); an enemy whose answer depends on more than the impact overrides `impactResponse`, as the Lurker does.

A `CombatantActor` supplies all four; an `Actor` or `EffectActor` that leaves out `impactResponse` or `signalResponse` does not react to any (it cannot be hit), and one that leaves out `deathResponse` or `timeoutResponse` lands and refreshes when it happens.

**Verbs** (you call them from a behaviour; one line each, grouped by what they do). A verb returns nothing, or a flag, unless it says it returns a scheduling signal to `yield`.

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
- `sound(cue)`: ask for a cue (`SoundCueId`); it plays only if its cue comes later in the order of cues (`CUES_WEAKEST_FIRST` in `sound-cues.ts`: groups from the weakest to the strongest, an equal cue does not interrupt) than the one playing.
- `changeSize(request)`: borrow another size (`{ size }`, with the place to try first as `prefer`), or give it back with `'previous'`; returns `false` when the street has no room for it.
- `takePartner(other)`: record that this actor is linked to `other` (its attacker, spawner or last broadcaster, or the player). Every write of a link goes through it; the scalper overrides it to keep its encounter count, which the original holds in the same byte.
- `setPlayerAttackerHeading()`: make the player react as if hit from this actor's side.

_Decide and react_

- `select(behavior, label, policy)`: build the action a hook returns (see section 5).
- `react(phase, test, { create }, { setAside }?)` and `stopReaction(phase)`: install and clear a reaction (section 4); the `test` should only ask. `setAside: true` keeps the action it interrupts, so that `resume()` can carry on with it.
- The first selection counts from the spawn: the interruption an actor's first selection declares applies as soon as the actor is placed, not only from its first update.
- `setInterruption(interruption)`: from this point of the action on, what may interrupt it: anything (`Interruption.ByAnything`, how every action begins), hits only (`ByHitsOnly`) or nothing (`ByNothing`).
- `leaveAtScreenEdge(exit)`: the reaction that runs `exit` once the actor is in the band at the edge of the screen. It uses `roamFreely()` (nothing keeps the actor inside the field any more) and `isInExitBand()` (whether it stands in that band), which a walk-off of your own uses too. `restoreAssetAndRefresh()` lands, gives back a borrowed size and refreshes: what `whenDead` and `whenTimedOut` do unless an enemy says otherwise.
- `chance(percent)`: true in that many rolls of a hundred, from the injected random draw (never `Math.random`); odds are written as percent.
  The draw has 200 values, so odds come in half percents (`chance(44.5)`); a chance of 0 or less never happens and 100 or more always does. It is one request for a draw whatever the odds.
- `horizontalPlayerDistance()`: how far the player is along the street, in world units.
- `partnerCommandMatches()`: whether the partner is still doing the action this one was partnered with.
- `countedPasses(passes)`: the passes of a stretch that repeats a count of times, local to that place of the action, so it survives a suspension and a resume: `const barks = this.countedPasses(move.barks); do { ... } while (barks.another());`. A counted stretch runs at least two passes (the original's loop tests after its second pass), so fewer than two is an error. (`carriedCountLeft(passes)` is the original's one shared counter, kept for the moves that hand a count on; see below. Do not use it.)

_End the action_

- `refresh()`: end this action and let selection start the next one; yields a signal.
- `resume()`: go back to an action that was set aside and carry on where it left off; yields a signal.
- `remove()`: free the slot and its place in the street; yields a signal.
- `setAsideAction()`: keep the current action so a reaction may interrupt it and `resume()` it later (a side effect, so it is a call of its own, never a `react` test).

`CombatantActor` (`src/game/actors/combatant.ts`) adds what every walking, striking enemy uses: `playSteps(steps, hit?)` (show each step, striking after each pose when given a hit), `alignPartnerAnchor(pose)`, `whenHoldEnds(hold)` (the reaction that ends a hold: it runs the hold's finish when the linked attack's state ends it, or its recover when it has seen the attacker move on), `reaction(behavior, label, policy?)` (a selection that nothing may interrupt), `isStaminaDepleted()`, `roamAndReturn()` and `keepInsideStreet()` (what the screen edge does to the actor), `isPlayerWithinMarginalReach()`, `isPlayerWithinStageReach()`, `isBeyondEntryLimit()`, `commandUnchanged()`, `partnerActionActive()` and `endHeldStrikeSound()`. `EffectActor` (`src/game/actors/effect.ts`), the base of thrown things and particles, adds the recovery sequences and their tests: `removeParticle`, `beginFixedRecovery`, `fallingRecovery`, `restartFacingRecovery`, `isAboveHighRowLimit`, `applyRandomHeightOffsetAndResetMotionPhase`, `beginRecovery`, `restartRecoveryCountdown`, `advanceRecovery`, `copyPartnerMovementFacing`, `chooseRandomHeightPhase`, `saveFixedAction`, `saveWhenFacingChanges` and `snapshotFacing`.

A kind tells the player's moves what it is through two flags of its class, both false unless the class overrides them: `tooHeavyToLift` (the player strains and collapses instead of lifting it, and it shakes off a transformation) and `answersHoldWithBubble` (holding it makes the player's hold answer with a speech bubble).

`tests/actor-surface.test.mjs` keeps the hook list, the four verb groups and the `CombatantActor` and `EffectActor` lists above in step with the classes.
Count your own passes (a bark three times, a walk twice) with `countedPasses(passes)`. `carriedCountLeft(passes)` is not for new enemies: it is the original's one counter per actor, which the shipped moves of the granny, the gorilla and the scalper hand on from one stretch to the next, and its comment says how.

## 6. Registering

A game is built from its families of actors (and its streets), both injectable. Nothing global is
edited. A family (`ActorFamily` in `src/game/actors/families.ts`) brings its kinds, the presets it
spawns and its hits; the game derives its roles, spawn presets, hit table and actor classes from the
list it is given:

```js
const BRAWLER = {
  kinds: {
    [BRAWLER_KIND]: {
      actor: BrawlerActor,
      size: MAFIOSO.size,
      sheet: EntityKind.Mafioso, // its poses, reaction poses and first frame
    },
  },
  spawns: {
    [BRAWLER_PRESET]: {
      role: BRAWLER_KIND,
      health: 2,
      entry: ENTER_FROM_RIGHT,
    },
  },
  hits: {
    [BRAWLER_HIT]: { impact: Impact.Combination, height: 40, near: 24, far: 50, damage: 1 },
  },
};
new GameComponents({ randomInteger: random, families: [...FAMILIES, BRAWLER] });
```

- **Names.** A family brings its own names and says `'hopper'` where the shipped game says `EntityKind.Mafioso`:
  - kinds, spawn presets (`LaunchedSpawn.preset` too) and hits: `kinds: { hopper: ... }`, `spawns: { hopper: ... }`, `hits: { spark: ... }`. A name two families both bring is an error naming it when the game is built.
  - impacts, signals and spawn behaviours: literal unions of the shipped names (`Impact.Knockdown`), so a misspelt name does not compile. Add your own by declaration merging into the shipped list, from the import you already have (`declare module 'badstr/enemy.js' { interface FamilyBehaviors { tumble: true } }`, also `FamilyImpacts` and `FamilySignals`), and write the constant `as const` so it keeps its literal type. Nothing else declares it. Two families that bring the same name mean the same thing: the name is one entry, and each family's actors answer it.
  - a start the enemy does not list is `this.unknownStart(mode)`; an `initialBehavior` of one's own returns it for a name it does not read.
  - `sound(cue)` takes the shipped `SoundCueId` names, each with a score (`assets/music/<name>.score`) and a place in the order of cues, and the cues the family itself brings (`sounds`, see Bringing your own sounds): a cue of one's own is a score file in the family's folder and the shipped cue it sounds like.

  The numbers the DOS recordings hold for kinds, presets, hits, impacts, cues and poses are tables of the tests (`tests/adapters/recorded/`).

- **Kind.** `Entity.role`, `ActorSpawn.role` and the roles are keyed by kind name; the family's `kinds` entry holds the actor class, the size
  and the kind whose pose sheet it shows (`sheet`, itself when absent).
- **Preset.** `spawns` is keyed by preset name; `ActorSpawn` has the kind, starting health, entry
  position and facing, and `timeoutSeconds` (counted by the engine in steps of sixteen updates, so a multiple of 0.32 s; `ActorSpawn` in `actors/entry.ts`) for actors with a
  timer. An unknown preset throws `RangeError('Missing spawn preset ...')`. A scenario's `EnemyCast` (`{ entries: { right: spawn } }`) must hold the very `ActorSpawn` object the family registers; the cast is found by that identity, so no enum has to grow. `enemy()` makes the spawns once, so the family it gives and the cast it holds (`stomper.cast`) share the objects. A street takes the cast as an argument and spawns it with `yield scene.spawn(cast, 'Stomper', { from: 'right' })` (the promenade of `examples/promenade/street.ts` takes an optional cast for its opening stretch; [docs/authoring-streets.md](authoring-streets.md) describes `spawn` and the stretches of a street).
- **Leaving.** A `CombatantActor` that is not told otherwise walks off to the left when its timer runs out (`standardExit`); a family overrides `whenTimedOut` only to leave another way.
- **Constructor.** `GameComponents(randomInteger?, { streets?, families? })`, and `BadstrGame`
  takes the same two as `GameEnvironment.streets` and `GameEnvironment.families`. The defaults are
  the shipped game, so existing callers are unaffected. `tests/authoring-trial.test.mjs` plays a
  family and a street registered this way through `BadstrGame`.

## 7. Spawning from a scenario

Streets are authored as stage generators in `src/scenarios/` and made by `street()` and listed in `ORIGINAL_STREETS`
(see `tests/synthetic-street.test.mjs`). A scenario asks for a family (`scene.spawn(mafioso, label, { from: 'left' })`), and the pool initializes the
entity from the game's spawns, which in turn builds the actor from its kind's class. A test can skip the
street and initialize the slot directly:

```js
game.spawner.spawn(1, BRAWLER_PRESET);
```

The player is slot 0. Spawning respects the street's room, so a preset whose size would
overlap one already on screen is retried later, as for built-in enemies.

## 8. Testing

[`tests/adapters/play-stage.mjs`](../tests/adapters/play-stage.mjs) sets a stage up and plays it in the game's real
update order (encounter, actions, geometry, sprite frames), with injected random (`() => 0`) and a fixed
control source, so a test states what it expects and not the setup:

```js
import { startCast, startStreet } from './adapters/play-stage.mjs';

// A player and the given enemies, no street: slot 0 is the player, the cast follows from slot 1.
const stage = startCast({ families, cast: [{ preset: BRAWLER_PRESET, x: 300 }] });
stage.update(60); // 60 updates

// A street entered at a checkpoint, its scenario spawning the cast as it plays.
const play = startStreet({ streets, families, streetId: 11, checkpoint: 0 });
const entered = play.until(() => play.present(BRAWLER_KIND)); // updates it took, or null after 600
```

A stage offers `entities` (the five slots), `player`, `withKind(kind)`, `present(kind)`, `first(kind)`, `blow(kind, impact)`,
`timeout(kind)`, `update(n)`, `until(done, limit)` and `game` (the `GameComponents`, for `game.actors.get(slot)` and the rest). Both
examples above are used as written by the two worked tests. To play a whole game with your families,
give `BadstrGame` `{ streets, families }`; `runSession(graphics, onBoundary, { streets, families })` in `tests/adapters/street-game-fixture.mjs` runs it on a bounded clock and calls `onBoundary(name, game)` at `menu.ready` (press `Digit4`, `'4'` to start), `stage.setup` (`enterAuthoredStreet(name, game, { streetId, checkpoint })` of the same file presses the key and sets `game.components.session.active` up for your street: its `streetId`, `checkpoint`, a `completion` of `STAGE_HELD` (`game/session/stage-completion.ts`: played until its last opponent is gone) and a `stageNumber`), `stage.enter` and `stage.frame.after` (once per frame; return `true` to end the session).

### Testing your enemy

Three calls make a stage do what a game would. Each names the kind, not a slot:

```js
stage.blow(KIND, Impact.Low); // a hit of this impact reached the first KIND: it plays its reaction
stage.timeout(KIND); // its time ran out, as `scene.triggerEnemyTimeouts()` does in a street
stage.first(KIND); // the entity itself (an error naming the kind when none is on the stage)
```

A test for "stands the first blow, falls to the second, burrows away on a timeout" is a `blow`, some
`update`s and an assertion on `shownPose?.image` or `health`, then a second `blow`; then `timeout` and
`until(() => !stage.present(KIND))`. A blow only asks for the reaction; to take health off, set
`first(KIND).health` as the hit would. [`tests/authoring-trial.test.mjs`](../tests/authoring-trial.test.mjs)
does all three.

Assert on state, not on the implementation: the enemy moved, the hit descriptor reached the player,
health fell (`stage.player.health`; `stage.player.blow.by !== undefined` says a hit has landed on the player), the role became undefined (a free slot has none), the pose it shows (`shownPose`) is the one its step named. Positions
and `projectedX` only advance when the geometry step runs; `update` includes it. Also assert that the
shipped families are unchanged. For anything that reaches the picture or sound, run
`npm run verify` and `npm run test:e2e:browser`; a change to an existing enemy needs
`npm run verify:reference` as well.

## 9. Rules an author must not break

These come from the original and are covered by replays and the reference. They hold for every enemy.

- **Update order.** Actors advance in descending slot order, every update, over the same entity record
  that movement, geometry and drawing use. Do not cache another actor's fields across a yield; read them
  when needed. Do not reorder or batch the loop.
- **Facing at refresh.** What an action does when it ends (`refresh()`) depends on which way the actor faces
  at that moment. A selection that must come back turned a fixed way says so with
  `facingOnRefresh: Facing.Left` (see `MafiosoActor.starts`), and `face(...)` is the only way to
  change facing in a behaviour. Never write `state.facing` or `direction` directly (lint refuses it in the actors).
- **Linked follow-ups.** An actor that throws or owns another entity (a blade, a purse, a bubble) is linked
  to it through `linked` (always set with `Actor.takePartner`, which the scalper overrides to keep a scalper's encounter count as the original's shared byte), and its next selection waits for the hold state to be idle
  (`whenHoldEnds`). A selection that must not accept a follow-up while it
  runs passes `allowsLinkedFollowup: false` (the mafioso's fast approach does). Spawn linked entities
  only through `LaunchedSpawn` data in the move, and align with `alignPartnerAnchor`, which applies the
  original's one-byte wrap.
- **Suspension.** A reaction that interrupts an action may set it aside (`setAsideAction`), and the saved
  generator resumes later with its local variables and its pose count intact. So keep progress in
  generator locals or in fields the action owns, never in a field that a different action can overwrite,
  and do not yield between a state change and the effect that depends on it. A generator must yield a
  scheduling signal (`presentFrame`, `refresh`, `remove`); same-update continuation, next-update pause
  and cancellation have different timing, so use the matching call, not a bare `yield`.
- **Mutually exclusive drops and ownership.** The pool has five slots (see Terms), and the street's room
  is claimed per size. Release through `remove()`; do not free storage by hand.
- **Randomness and sound order.** Draw random numbers and request cues in the order the original does, and
  only through the injected source and the cue ids in the moves. The replays compare the order and timing
  of sound requests, and a different draw order changes what happens many frames later.
- **Units.** `x` and `y` are unsigned positions in wrapping spaces (x 0..511, y 0..255) and the wrap is
  observable. `direction`, `side`, `horizontalDelta` and `linkedAnchorDelta` are signed; use
  `ActorDirection.Right/Left` and `nudge`, not byte arithmetic.

## What the bitmaps can and cannot tell

A pose's drawn width and height come from its bitmap (scaled to world units). The other fields cannot: every sprite bitmap is cropped to its opaque pixels, so its opaque bounding box is the whole bitmap (`tests/pose-bitmaps.test.mjs`).

Over the 128 poses that have a picture, `hurt.near`/`far`/`floor`/`ceiling`, `anchor`, `bearing` and `bottomInset` match no function of the picture (the nearest, `ceiling` against the bitmap's rows, is off by one to three rows in most poses and exact in 7), so they are authored: a hurt box is narrower and lower than the art, the anchor is the body's origin, and the bearing and inset place the picture against the ground line.

`bearing` and `bottomInset` are zero in 86 and 106 of the 128 poses, which is why a declaration omits them.

## What an actor may use of the game

An actor reaches the game only through its `game`, an `ActorContext` (`src/game/actors/context.ts`) that `GameComponents` builds once and hands to every `ActorClass`. It names the whole authoring surface: the definition tables for hit reach and sizes, the entity pool, the other actors by slot, spawning and size changes, geometry (anchors, frames, who a hit reaches), sound requests, scoring, the active player and street, the controls the player's actor reads, the shake of the next frame, and the random source. Each member is the narrowest slice of its subsystem; a family that needs more adds the member to `ActorContext`, which is the one place the surface grows, and the compiler rejects any other reach into the game.
