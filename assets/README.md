# Assets

Every picture of the game lives here, and the recording of every effect. The scores of the music and the effects live in [`src/sounds/`](../src/sounds/README.md). These files are the game's content. To repaint a picture, replace it in place with the same name and size. A folder of your own, as the examples do ([`examples/`](../examples)), keeps new content out of the shipped set; the guides for an [enemy](../docs/authoring-enemies.md) and a [street](../docs/authoring-streets.md) say how to wire it in.

## Where each kind of file is

| What                        | Where                                                                                  | Name and size                                                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| A sprite drawing            | `graphics/sprites/<actor>/<drawing>.png`                                               | The base drawing uses the pose name in kebab-case. Extra drawings use the same dimensions and anchor.                                     |
| A small-talk bubble         | `graphics/bubbles/<name>.png`                                                          | 30 rows high with the tail at the lower left. One for each word of the small talk.                                                        |
| The HUD background          | `graphics/hud/background.png`                                                          | Opaque artwork stretched to the top 16% of the screen, currently 320 × 32                                                                 |
| Loose HUD teeth             | `graphics/hud/loose-tooth-*.png`, `graphics/hud/loose-fang-*.png`                      | 8 × 8 each. Four quarter turns, `a` to `d`, of a knocked-out tooth and fang.                                                              |
| HUD faces                   | `graphics/hud/brawler-*.png`, `graphics/hud/<opponent>-*.png`                          | 28 × 32 each. Every face has a resting pose, an idle action and a dazed reaction.                                                         |
| HUD teeth and gums          | `graphics/hud/stamina-*.png`                                                           | 8 × 8 per tooth or gap. The 4 × 8 mouth corner is mirrored at the left.                                                                   |
| HUD props                   | `graphics/hud/life.png`, `graphics/hud/pow.png`, `graphics/hud/sausage.png`            | Spare shorts and impact stars are 8 × 8. The sausage is 28 × 8.                                                                           |
| The screen font             | [`fonts/press-start-2p-latin.woff2`](fonts/press-start-2p-latin.woff2)                 | Press Start 2P at 8 px, with a one-pixel italic slant                                                                                     |
| Full-screen illustrations   | `graphics/title.png`, `graphics/splash.png`, `graphics/scores.png`, `graphics/won.png` | Opaque 8:5 images, currently 320 × 200 each                                                                                               |
| Title and pause menus       | `graphics/menu.png`, `graphics/pause.png`                                              | Opaque 640 × 400 pictures with room for a column of choices on the left                                                                   |
| The link to the source      | `graphics/menu-github.png`                                                             | 75 × 75 on a transparent background: GitHub's cat as a prizefighter, drawn by the title menu                                              |
| The Controls page           | `graphics/keys.png`                                                                    | Opaque 640 × 400: the brawler's empty mouth on the right, black on the left for the choices                                               |
| The keys                    | `graphics/key.png`, `graphics/key-hit.png` and their variants beside them              | Teeth on a transparent background, 80 × 64 for one place, 120 or 240 wide for longer keys. The arrows are 36 × 36.                        |
| The Share bubble            | `graphics/scores-bubble.png`                                                           | Granny's empty shout on a transparent background, with the tail at the upper left. The [table](../src/lobby/high-scores.ts) writes in it. |
| The page's icons            | `page/icon-*.png`                                                                      | The brawler's face, square. The number is the size. [The page](../index.html) names each one.                                             |
| The picture for other sites | `page/card.png`                                                                        | 1200 × 630. Social apps show it with a link to the game.                                                                                  |
| A street's scenery          | `graphics/panoramas/<section>.png`                                                     | 200 rows high, 8 pixels per world column. See [panoramas](graphics/panoramas/README.md)                                                   |
| The recording of an effect  | `sounds/<effect>.wav`                                                                  | Mono, 16 bits, 48 kHz. Made by `npm run sounds:bake`                                                                                      |

Every picture is an 8-bit indexed PNG with its own palette of up to 256 colors: a pixel is the color its file gives its number, and the file's transparent number (in a sprite) draws nothing. A pixel whose number the palette does not have stops the build with the file. A `.bmp` is refused. Panoramas are opaque.

## Remade artwork

The Credits choice of the main menu shows the title illustration with the authors of the 1987 game, then a page with the makers of this one. Keep the lower left of the title clear for the names. The [menu](../src/lobby/menu.ts) draws the choices and highlights beside the brawler. The boombox belongs on the main menu and the crushed trash can on the pause screen. Leave the left 44% of both pictures black. The [cat](graphics/menu-github.png) that links to the source stands in the lower right corner of the main menu, so keep that corner of the pavement clear. On the Controls page the keys are the brawler's teeth and the one that hits is gold. The [page](../src/lobby/key-picture.ts) sets them in the mouth of `keys.png` and prints the letters, so leave the mouth empty and the teeth blank. The stage cards use `splash.png` to show the brawler crashing through the brick wall. `won.png` is the party behind the banner of a won game. The left side of the picture of Granny and her trophy holds the live standings and initials. The game places controls and text in screen percentages so they scale with the picture.

The [HUD](../src/hud/hud.ts) imports each piece directly, and each [enemy](../src/units/enemies/) its own face. Keep the brick wall opaque and the moving parts on transparent backgrounds. Use the same anchor for all poses of a face. Check the [art direction](../docs/art-direction.md) before adding anything. Everything has to be ridiculous.

## Screen text

The game uses [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) by CodeMan38, the Latin 400 file from Fontsource 5.2.7 ([SIL Open Font License](fonts/OFL.txt)). [Canvas](../src/rendering/canvas-font.ts) draws whole lines at 8 px in the browser and in Node replays. The top three rows lean one pixel to the right for the italic style. The game needs no installed font or network request.

## Add a sprite

Start from a copy of [`examples/stomper`](../examples/stomper). Give the enemy and its folder the same name. [`tests/stomper-enemy.test.mjs`](../tests/stomper-enemy.test.mjs) plays it in a street and is the template for trying yours.

1. Draw an indexed PNG under `pictures/<actor>/<pose>.png`. Crop it to the figure and leave the rest transparent.
2. Give the pose a PascalCase name that describes the action and what distinguishes this frame. For example, `JumpKickLegExtended` loads `jump-kick-leg-extended.png` while `SpinKickLegExtended` loads `spin-kick-leg-extended.png`.
3. Import the whole folder when one unit uses all the pictures, as [Stomper](../examples/stomper/stomper.ts) does. For a shared folder, import each PNG in the unit that uses it, as [Lurker](../examples/lurker/lurker.ts) and its [pebble](../examples/lurker/pebble.ts) do.

For shipped actors use `graphics/sprites/<actor>/`. Keep thrown objects, drops and speech bubbles with the actor that uses them. For example, Granny’s folder holds `thrown-purse.png`, `bubble-brute.png` and `bubble-exclamation.png`. The Bulldog’s folder holds `bubble-nice-dog.png`. The [companion declares its pose](../docs/authoring-enemies.md#poses) with the full path, such as `picture: 'granny/thrown-purse'`. Shared fight animations live in `fight-cloud/`.

[Animate a pose](../docs/authoring-enemies.md#animate-a-pose) by listing its extra drawings in `frames`. Shipped sprites use one pixel per world unit at `artScale: 2`. Keep the base drawing tightly cropped. Leave transparent room for movement in the additional PNGs, especially around a retracting fist or rising heel. Check the sequence facing both ways against a light street and a dark one.

Use the [motion CLI](../docs/authoring-units.md) to inspect changes of drawing. Run `npm run --silent motion -- --unit player --move walk --at 500` for the indexed PNGs and playback samples around one transition. Use `--extract` to export the entire move.

## Add a sound

Edit a shipped effect in [`src/sounds/effects/`](../src/sounds/effects/). The [sound guide](../src/sounds/README.md) explains the notes, waveforms and timing. Then run `npm run sounds:bake`, which writes its recording to [`sounds/`](sounds/). Never edit a recording by hand: `npm run check:tools` compares each with its score. For a new effect, follow [the jump](../src/sounds/jump.ts) and its [score](../src/sounds/effects/jump.json). A unit can also declare its own cue, as [Stomper](../examples/stomper/stomper.ts) does.

## Add a panorama

1. Choose or paint [sections](graphics/panoramas/README.md) with matching pavement and drainpipe edges. Use opaque indexed PNGs, 200 pixels high and a multiple of eight pixels wide. Paint through the top 32 rows behind the HUD so the camera can move up.
2. Import them in a [street definition](../src/streets/street-one.ts) and call `panorama(name, ...sections)` in left-to-right order. You can reuse sections and entire stretches.
3. Check every opening, restart and gate. The combined width sets the street length. See [authoring a street](../docs/authoring-streets.md#the-picture).

`npm run build` compiles it and the street plays like any other: `startStreet({ streets: [...SHIPPED_STREETS, yours], streetIndex: SHIPPED_STREETS.length })` in a test (see "Testing it" in the street guide). To ship it, add it at the end of `SHIPPED_STREETS` in [`shipped-streets.ts`](../src/streets/shipped-streets.ts), give it a stop in `SHIPPED_ROUTE` and name that stop in [the lab's list of stages](../examples/punch-lab/stops.ts).
