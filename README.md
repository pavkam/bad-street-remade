# Bad Street Brawler Remade

A browser remake of **Bad Street Brawler** (© 1987 Beam Software), programmed by Andrew Davie and David Pentecost with art by Russel Comte. This edition has a new illustrated opening, lobby, high-score table and HUD. All fourteen streets run with their artwork, music, encounters and controls. A Canvas presents the frames and Web Audio plays the music and the percussion of the fight.

**Everything has to be ridiculous.** See the [art direction](docs/art-direction.md) for the slapstick, pixel art and the reason your spare lives are hanging on a clothesline.

## Play

[Play Bad Street Brawler Remade in your browser](https://pavkam.dev/bsb/).

To run it locally, use Node.js 22.18 or a newer 22.x release.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:8088) or the hosted version. The title opens as soon as the page loads; sound starts with your first key press or tap. Click or tap a menu item, or move with **↑ ↓** and press **Enter** to select. Use **← →** to change the stage and audio settings. **Controls** shows the moves and **High Scores** opens the standings.

Move with the arrows. Hold a direction and press **Enter**, **Numpad 5** or either **Ctrl** to attack. On macOS, Ctrl with an arrow switches desktops or opens Mission Control by default, so use **Enter** there or turn those shortcuts off. Press **Esc** for the pause menu. Change **All Sound** or **Music**, look up the controls or check the standings. Press **Esc** to go back and **Esc** again to resume. Choose **Main Menu** and confirm to leave the current game.

Your high scores stay in your browser. Click Granny's **Share!** bubble on the score table, or press **S**, to [send your score](docs/gameplay/scoring.md#tell-everyone) to somebody who thinks they can beat it.

See the [game rules](docs/gameplay/index.md) for attacks, enemies, checkpoints, the street route, scoring and sound.

## Credits

Choose **Credits** on the main menu: the game's sign with the authors of the original, then the makers of the remake. The prizefighting cat on the main menu opens this repository.

| Bad Street Brawler · © 1987 Beam Software          | Bad Street Brawler Remade                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| **Programming** · Andrew Davie and David Pentecost | **Browser remake** · Alexandru Ciobanu                                     |
| **Art** · Russel Comte                             | **New illustrations** · Made with OpenAI ImageGen and adapted for the game |
| **Publisher** · Mindscape                          | **Font** · [Press Start 2P](assets/README.md#screen-text) by CodeMan38     |

## Punch Lab

Run `npm run lab` to open a separate [one-screen test street](examples/punch-lab/README.md). Send in an opponent, change your attacks while you play, watch every animation picture by picture, hear each sound with the attack that makes it and open any street in god mode. The rubber chicken is off duty.

For longer streets, browse the [scenery catalogue](assets/graphics/panoramas/README.md) and [join sections in a street definition](docs/authoring-streets.md#the-picture).

## Change the game

Use the [documentation index](docs/README.md) to find the guide and agent skill for your change. The [architecture tour](docs/architecture.md) explains how the game, playfield, units and streets work together.

- [Create a unit](docs/authoring-enemies.md) and [inspect its motion](docs/authoring-units.md). Try `npm run --silent motion -- --unit player --move walk --at 500` for the drawings around the heel plant, a contact sheet and measurements in JSON.
- [Write a street](docs/authoring-streets.md) with its own cast, script, checkpoints and scenery.
- [Work on the UI](.agents/skills/authoring-ui/SKILL.md) or [write music and effects](src/sounds/README.md). Listen to changes in [Punch Lab](examples/punch-lab/README.md#hear-a-move-over-the-music).

## Check it

| Command                    | Scope                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `npm run test:gameplay`    | [Movement, combat, street progression, camera and shake](docs/verifying-gameplay.md)       |
| `npm run verify`           | Build, types, lint, formatting and the full Node test suite, including gameplay            |
| `npm run test:e2e:browser` | [Chromium checks](tests/browser-e2e/README.md) for the page, controls, rendering and audio |
| `npm run check:tools`      | [Motion Studio](tools/README.md#motion-studio) and its command-line output                 |

Install Chromium once with `npx playwright install chromium --only-shell`. Run build and test commands one at a time in each checkout because they share `dist/`. GitHub Actions runs verification and Chromium on pushes and pull requests.

The [test guide](tests/README.md) explains how to narrow failures. The [gameplay guide](docs/gameplay/index.md) and the tests define how the game behaves.

## Publish

[Game verification](.github/workflows/verify.yml) publishes the game to GitHub Pages after both the standard checks and Chromium pass on `main`. To republish the current version, choose **Actions → Game verification → Run workflow** and select `main`. The game's one address is [pavkam.dev/bsb](https://pavkam.dev/bsb/), a page of the main site that shows this build in a frame and carries the same icons and card. The project's own Pages address only holds the files and sends visitors there. Keep asset paths relative to the document so they work locally and in the project's folder.
