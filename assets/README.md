# Assets

Everything the game draws and plays from files lives here. These files are the game's content. The pictures, scores and panoramas of the original are held by name by pinned tests: replace one in place (same name, same size) and the tests that hold it fail, as they should; add a file beside them and nothing of the original is touched, so no pin fails. A folder of your own, as the examples do ([`examples/`](../examples)), keeps new content out of the shipped set; the guides for an [enemy](../docs/authoring-enemies.md) and a [street](../docs/authoring-streets.md) say how to wire it in.

## Where each kind of file is

| What                     | Where                                                                      | Name and size                                                                                                             |
| ------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| A sprite (one pose)      | `graphics/sprites/<family>/<pose>.png`                                     | The pose's name in kebab-case (`WalkWide` is `walk-wide.png`), cropped to its opaque pixels; one pixel is two world units |
| A status-panel piece     | `graphics/hud/<name>.png`                                                  | 8 × 8: `stamina-filled`, `stamina-depleted`, `stamina-end`, `life`, `lives-end`; named in `src/hud/hud.ts`                |
| The screen font          | `graphics/font.png`                                                        | 128 × 24: one 8 × 8 cell per glyph; `src/rendering/font.ts` maps characters to cells                                      |
| The title and the splash | `graphics/title.png`, `graphics/splash.png`                                | 320 × 200 and 640 × 200                                                                                                   |
| A street's scenery       | `graphics/panoramas/<name>.png` and `<name>.json` (+ `<name>-<entry>.png`) | 168 rows high, 8 pixels per world column; see [panoramas](graphics/panoramas/README.md)                                   |
| A sound cue              | `music/<cue>.score`                                                        | The first line is `cue <cue>`; notation in [music/README.md](music/README.md)                                             |
| The instruments          | `music/instruments.patches`                                                | Shared by every cue                                                                                                       |

Every picture is an 8-bit indexed PNG with its own palette of up to 256 colours: a pixel is the colour its file gives its number, and the file's transparent number (in a sprite) draws nothing. A pixel whose number the palette does not have stops the build with the file. A `.bmp` is refused. Panoramas are opaque.

## Add a sprite

Start from a copy of [`examples/stomper`](../examples/stomper) (an enemy: `stomper.ts`, `pictures/stomper/`, `sounds/`); rename the folder, the files and the `name` of the enemy, which must be the name of its picture folder. [`tests/stomper-enemy.test.mjs`](../tests/stomper-enemy.test.mjs) plays it in a street and is the template for trying yours.

1. Draw the PNG in your family's picture folder, `pictures/<enemy>/<pose>.png` ([`examples/lurker/pictures`](../examples/lurker/pictures)): an indexed PNG with any palette, its transparent colour drawing nothing, cropped so the figure touches all four edges.
2. Name the pose in the enemy: `poses: { Pounce: { anchor: 20, hurt: BODY } }` in CamelCase; `anchor` and `hurt` only where the figure differs from its picture ([the poses](../docs/authoring-enemies.md#poses)).
3. Hand the folder to the game: `readPictureFolder('examples/lurker/pictures')` in a test, or `node tools/build/build-page.mjs <page.ts> <out.js> <name>=<folder>` for the page ([a page of your own](../docs/authoring-enemies.md#a-page-of-your-own)).

To put a sprite in the shipped set, add the file under `graphics/sprites/<family>/` and the pose in the enemy's file, `src/actors/<enemy>.ts`; a new enemy also needs its kind in `src/actors/kinds.ts` and its place in `FAMILIES` (`families.ts`).

## Add a sound

1. Write `sounds/<cue>.score` in your family's folder; its first line is `cue <cue>` ([`examples/stomper/sounds/stomper-thud.score`](../examples/stomper/sounds/stomper-thud.score), 8 lines). An instrument of your own goes in `sounds/instruments.patches`.
2. Say which shipped cue it ranks with: `sounds: { thud: { like: SoundCueId.Jump } }` in the enemy.
3. Play it from a move or behaviour: `this.sound(sounds.thud)`.

Pages take the folder as `sounds:<name>=<folder>` of `build-page.mjs`; a test reads it with `readSoundFolder(folder)`. To put a cue in the shipped set, add the file, its id to `SoundCueId` and its group in `CUES_WEAKEST_FIRST` (`src/audio/sound-cues.ts`).

## Add a panorama

1. Paint `graphics/panoramas/<name>.png`: 168 rows, a width of 8 pixels for each world column, opaque, in any colours of the palette.
2. Copy the manifest of a shipped panorama to `<name>.json` and set `image`, `size.width`, `endColumn` (the width divided by 8) and the `entries`: one per restart point, `opening` first, each with its `firstColumn` and `playableColumn`. Where the street looks different from a restart point on, paint a whole second picture, `<name>-<entry>.png`, and name it in that checkpoint (`panorama`).
3. Name it in a street: copy [`examples/promenade/street.ts`](../examples/promenade/street.ts), set `panorama: '<name>'` and an `id` ([authoring a street](../docs/authoring-streets.md)).

`npm run build` compiles it and the street plays like any other: `startStreet({ streets: [...ORIGINAL_STREETS, yours], streetId })` in a test (see "Testing it" in the street guide). A street of the shipped list is one more `Street` in `src/streets/original-streets.ts`.
