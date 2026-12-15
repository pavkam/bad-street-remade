# Plan: projectiles, behaviours and pictures that a family brings (#575 A, D, F)

Status: plan only. Done already on this branch: claimIds (E), the jumping, projectile, artwork and entry sections of the guide (C, B),
the Hopper test. A waits for #670 (new verbs); D and F touch `src/game/actors/`, which agent-session owns until #597/#670 are in.

## A. One projectile base, used by a shipped projectile too

The straight projectile the Spark is already exists in the shipped game: `ThrownObjectActor.travelingImpact`
(`src/game/actors/props/thrown-object-actor.ts:141-160`, moves `props/thrown-object-moves.ts`, `travelingImpact` and
`finishTravelingImpact`). It locks the action, removes itself at the screen edge with an expiry cue, flies one step per update
until its hit lands, sounds the hit cue and leaves. The granny purse and the invisible projectile play it (`SpawnBehavior.Default`).
The ball (random height each update, stops above row 20), the banana (alternating faces) and the blade (a short strike, no flight)
differ in the loop and stay as they are.

Proposal, after #670: `ProjectileActor extends EffectActor` in `actors/effect.ts` (or a file of its own beside it) with one authored move
`{ flight: ShiftedFrame, hit: StrikeRequest, hitCue?, expireCue? }` and the hooks `initialBehavior` = fly. `ThrownObjectActor` stops
writing `travelingImpact`/`finishTravelingImpact` itself and delegates to the base (it keeps collectables, bombs, bounce). A family writes
`kinds: { [id]: { actor: ProjectileActor, projectile: moves.spark } }` or a two-line subclass. The Hopper's `SparkActor` shrinks to that.
Shipped change: only the code path of the purse and the invisible projectile moves. Proof of identity: the lifecycle pin
(`tests/fixtures/actor-lifecycle.json`), the yield pins for `props`, `verify:candidate` (88 tapes) and one reference run; the labels
`'spawn:default'` stay as they are. No second way to throw that only new enemies use: the purse is the first user.

## D. Behaviours are names a family declares

Today `SpawnBehavior` is a closed enum (`actors/action.ts:39-54`, 198 uses in 38 files) and `LinkedSpawn.behavior`, a street's spawn and
`initialBehavior(mode)` switch on it. The values are already strings (`'linked-attack'`); the recorded identity labels are written by hand
in each `select(..., 'spawn:LinkedAttack')` and do not derive from the enum, so a rename of the type changes no recorded string.

Steps: (1) `type BehaviorName = string`; the enum stays as a const object of the shipped names (`SpawnBehavior.Default` = `'default'` ...),
so no shipped call site changes. (2) `ActorKind.behaviors?: readonly string[]`: the names the kind's `initialBehavior` handles; the shipped
kinds declare theirs (derived once from their switches, asserted by a test that plays every declared name and by the existing
"Unsupported initial behavior" throw staying the fallback). (3) `checkFamilies` rejects a `LinkedSpawn` or a street spawn that names a
behaviour its target kind does not declare, with the kind and the name in the message (today it fails when the spawn runs). (4) The guide
says: a family that needs a second way for a kind to appear adds a name to `behaviors` and a case to `initialBehavior`.
Shipped change: none by value; the proof is the existing pins unchanged plus a test that every shipped name round-trips. Cost: touches the
type in many files (mechanical), so do it right after #670 in one commit.

## F. A family brings its own sheet and pictures

Today a kind's pictures need four hand edits outside the family: `actors/sheets.ts` (a static `actorPoses` by `EntityKind`, plus the derived
`spritePoses`, `spriteFiles`, `sheetOfPose`, `INITIAL_POSE`), the bitmaps under `assets/graphics/sprites/<name>/` which the build
bundles as `badstr:actor-artwork` (`resources.ts:1-20, 242-284`, checks both ways that every pose has a bitmap and none is left over),
an `ArtworkVariant` in `entities/artwork-rules.ts`, and a number in the adapters' global order. After #593 nothing numbers poses in `src/`,
so only the first three remain.

Proposal (F1, no new budget rectangles):

1. **A kind may bring its sheet.** `ActorKind` gains `poses?: PoseSheet` (a `poseSheet('hopper', {...}, reactions)` value, the same type the
   shipped sheets are); `sheet?` stays for wearing another kind's. A kind has one or the other. The game builds its sheet table from
   `[...shipped sheets, ...family sheets]` and keeps it on `ActorContext` (`game.sheets`). The shipped sheets come first and are the same
   objects, so every shipped pose object, picture name and identity compare is as today.
2. **The few global readers use the game's table**: `pose-ref.ts` (`poseOf`, `sheetOfPose`, the curled set), `families.ts`
   (`checkStandardExit`), `shared/combat-moves.ts` (module-level reads of the player and mafioso poses stay: they are shipped sheets),
   `entities/pool.ts` and `rendering/scene/renderer.ts` (`INITIAL_POSE`, a shipped pose, unchanged), `resources.ts` (`spriteFiles`).
3. **Pictures come with the family.** `BadstrGame`/`GameComponents` options gain `pictures`: the bitmaps of the family's folder keyed by the
   pose's `image` (`'hopper/walk.bmp'`). `loadArtwork` (resources.ts) validates the union both ways as today and decodes the extra ones into
   the same `sprites` map the renderer already looks poses up in (`pose.image`, since step 4). In the browser build a family's folder is
   bundled by a build step that globs `<family>/**/*.bmp` the way `assets/graphics/sprites` is today; in tests a helper reads a folder.
   A folder of pictures is the whole of the family's art: no edit of `resources.ts`, `sheets.ts` or the build list per enemy.
4. **Artwork variant: choose, do not place.** The kind keeps `artwork: ArtworkVariant.X`. The vocabulary (guide, "Artwork and entry
   positions") covers every size class the shipped enemies use; a new enemy picks the one that fits its pictures' size. See below for why this is
   the right level.
   Identity proof for F1: the 142-pose table digest in `tests/pose-numbers.test.mjs`, `actor-poses`, the present-frame gate (agent-render's
   73,366 presents CGA+EGA), `verify:candidate`, one reference run. A family that brings nothing changes nothing, so the shipped game takes the
   same path with an empty extra table. Agent-session (resources, session) and agent-render (renderer's `INITIAL_POSE`, sprite map) must agree the
   option's name and the loader first.

### What the DOS sprite budget still decides in play, and what is bookkeeping

Decides (observable, covered by tapes):

- **Which enemies may be on screen together.** A shared variant is blocked by any held shared variant whose region overlaps (`assets.ts:61-66`,
  `artworkRegionsOverlap`), tried against its twin when taken (`LowerLeft`/`LowerRight`, `TallLeft`/`TallRight`); the spawn then waits and retries
  (`retryLater` only for `TallLeft`); at most `MAX_SHARED_ASSET_OWNERS` shared holders at once (`pool.ts:382`); a prop or the player's variant is
  held by one actor at a time (`assets.ts:68-70`), so a bomb, a heart and a blade never coexist; a speech bubble gives way to any shared
  variant that needs its cells (`assets.ts:136-150`). These timings move encounters, so they are verified by the tapes.
- **Where an actor stands vertically**: `heightLane` and `spawnLane` (`geometry.ts:219`, `assets.ts:122,282`, `actor.ts:224`).
- **Horizontal measures from the variant**: `width` for the mirror offset and right edge (`geometry.ts:86,106`, `rendering/scene/frame.ts:264`)
  and `linkedAnchorWidth` for held/linked anchors (`actor.ts:345`, `combatant.ts:176`).
- **The edge mask's owner records** for cells 0-3 and 10-13 (`EDGE_MASK_ARTWORK_CELLS`, `assets.ts:78-79`), which the glyph-255 occlusion reads.
- The full-field variant's short action bank (`hasShortActionBank`).

Bookkeeping only: the tile arithmetic (`firstCell`, `tilesPerRow`, a region's row/column) beyond overlap and the eight owner records, the 12-pixel
tile grid as pixel storage (the browser draws each pose from its own BMP), the variant numbering 0 to 9 kept for the recorded fixtures
(`LowerBand` and `ThreeColumns` are selected by no kind).

So the budget's whole effect on a new enemy is which existing footprint it takes and, with it, whom it may share the screen with: that is a
choice among ten named variants, not a rectangle to place. A genuinely new footprint (an enemy wider than `LowerLeft`) is F2: a family declares
`{ columns, rows, lane }` and the engine must prove it overlaps nothing it should not; that is a game-design decision about who may share the
screen and is not needed for any enemy of a shipped size class. Defer F2 until an enemy needs it.
