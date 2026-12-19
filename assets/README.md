# Assets

Every picture of the game lives here; its sounds are modules in [`src/sounds/`](../src/sounds/README.md). These files are the game's content. The pictures and panoramas of the original are held by name by pinned tests: replace one in place (same name, same size) and the tests that hold it fail, as they should; add a file beside them and nothing of the original is touched, so no pin fails. A folder of your own, as the examples do ([`examples/`](../examples)), keeps new content out of the shipped set; the guides for an [enemy](../docs/authoring-enemies.md) and a [street](../docs/authoring-streets.md) say how to wire it in.

## Where each kind of file is

| What                            | Where                                                                       | Name and size                                                                                                             |
| ------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| A sprite (one pose)             | `graphics/sprites/<family>/<pose>.png`                                      | The pose's name in kebab-case (`WalkWide` is `walk-wide.png`), cropped to its opaque pixels; one pixel is two world units |
| The HUD background              | `graphics/hud/background.png`                                               | Opaque artwork stretched to the top 16% of the screen, currently 320 × 32                                                 |
| HUD faces                       | `graphics/hud/brawler-*.png`, `graphics/hud/bulldog-*.png`                  | 28 × 32 each. Each mascot has a resting pose, an idle action and a dazed reaction.                                        |
| HUD teeth and gums              | `graphics/hud/stamina-*.png`                                                | 8 × 8 per tooth or gap. The 4 × 8 mouth corner is mirrored at the left.                                                   |
| HUD props                       | `graphics/hud/life.png`, `graphics/hud/pow.png`, `graphics/hud/sausage.png` | Spare shorts and impact stars are 8 × 8. The sausage is 28 × 8.                                                           |
| The screen font                 | [`fonts/press-start-2p-latin.woff2`](fonts/press-start-2p-latin.woff2)      | Press Start 2P at 8 px, with a one-pixel italic slant                                                                     |
| Opening and lobby illustrations | `graphics/title.png`, `graphics/splash.png`, `graphics/scores.png`          | 320 × 200 each                                                                                                            |
| A street's scenery              | `graphics/panoramas/<name>.png` (+ `<name>-<entry>.png`)                    | 168 rows high, 8 pixels per world column; see [panoramas](graphics/panoramas/README.md)                                   |

Every picture is an 8-bit indexed PNG with its own palette of up to 256 colors: a pixel is the color its file gives its number, and the file's transparent number (in a sprite) draws nothing. A pixel whose number the palette does not have stops the build with the file. A `.bmp` is refused. Panoramas are opaque.

## Remade artwork

The new illustrations were generated for this edition and scaled to the original 320 × 200 canvas with an indexed palette per picture. The launch page and lobby share the title illustration. Keep the lower left clear for Play, credits and menu choices. The splash and stage cards show the brawler crashing through the brick wall. The left side of the picture of Granny and her trophy holds the live standings and initials. The game places controls and text in screen percentages so they scale with the picture.

The [HUD](../src/hud/hud.ts) imports each piece directly. Keep the brick wall opaque and the moving parts on transparent backgrounds. Use the same anchor for all poses of a face. Check the [art direction](../docs/art-direction.md) before adding anything. Everything has to be ridiculous.

## Screen text

The game uses [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) by CodeMan38, the Latin 400 file from Fontsource 5.2.7 ([SIL Open Font License](fonts/OFL.txt)). [Canvas](../src/rendering/canvas-font.ts) draws whole lines at 8 px in the browser and in Node replays. The top three rows lean one pixel to the right for the italic style. The game needs no installed font or network request.

## Add a sprite

Start from a copy of [`examples/stomper`](../examples/stomper) (an enemy: `stomper.ts`, `pictures/stomper/`); rename the folder, the files and the `name` of the enemy, which must be the name of its picture folder. [`tests/stomper-enemy.test.mjs`](../tests/stomper-enemy.test.mjs) plays it in a street and is the template for trying yours.

1. Draw the PNG in your family's picture folder, `pictures/<enemy>/<pose>.png` ([`examples/lurker/pictures`](../examples/lurker/pictures)): an indexed PNG with any palette, its transparent color drawing nothing, cropped so the figure touches all four edges.
2. Name the pose in the enemy: `poses: { Pounce: { anchor: 20, hurt: BODY } }` in CamelCase; `anchor` and `hurt` only where the figure differs from its picture ([the poses](../docs/authoring-enemies.md#poses)).
3. Hand the folder to the game: `readPictureFolder('examples/lurker/pictures')` in a test, or `node tools/build/build-page.mjs <page.ts> <out.js> <name>=<folder>` for the page ([a page of your own](../docs/authoring-enemies.md#a-page-of-your-own)).

To put a sprite in the shipped set, add the file under `graphics/sprites/<family>/` and the pose in the enemy's file, `src/units/enemies/<enemy>.ts`; a new enemy also needs its kind in `src/units/kinds.ts` and its place in `FAMILIES` (`families.ts`).

## Add a sound

A sound is no file here but a value in TypeScript: `export const thud: GameSound = { name, strength, voices }`, in the enemy's own file ([`examples/stomper/stomper.ts`](../examples/stomper/stomper.ts)) or, for the shipped set, in a file of its name in [`src/sounds/`](../src/sounds/README.md), which has the notation. Play it from a move or behaviour: `this.sound(thud)`.

## Add a panorama

1. Paint `graphics/panoramas/<name>.png`: 168 rows, a width of 8 pixels for each world column (the width is the street's length), opaque, in any colors of the palette.
2. Where the street looks different from a restart point on, paint a whole second picture, `<name>-<entry>.png`, and import it in that checkpoint (`panorama`).
3. Name it in a street: copy [`examples/promenade/street.ts`](../examples/promenade/street.ts), import the picture and set `panorama` to it ([authoring a street](../docs/authoring-streets.md)).

`npm run build` compiles it and the street plays like any other: `startStreet({ streets: [...SHIPPED_STREETS, yours], streetIndex: SHIPPED_STREETS.length })` in a test (see "Testing it" in the street guide). A street of the shipped list is one more `Street` in `src/streets/shipped-streets.ts`.
