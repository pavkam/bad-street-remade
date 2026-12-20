# Bad Street Brawler Remade

A browser remake of **Bad Street Brawler** (© 1987 Beam Software), programmed by Andrew Davie and David Pentecost with art by Russel Comte. This edition has a new illustrated opening, lobby, high-score table and HUD. All ten streets run with their artwork, music, encounters and controls. A Canvas presents the frames and Web Audio plays the tones and impact sounds. The game is checked against baselines of its own: every recorded tape is replayed and compared, frame by frame, with what the game did when the baseline was written.

**Everything has to be ridiculous.** See the [art direction](docs/art-direction.md) for the slapstick, pixel art and the reason your spare lives are hanging on a clothesline.

## Play

Use Node.js 22.18 or later in the 22.x series.

```sh
npm ci
npm start
```

Open [the local game](http://127.0.0.1:8088) and click **Play**. Click or tap a menu item, or move with **↑ ↓** and press **Enter** to select. Use **← →** to change the stage, player count and audio settings. **Controls** shows the moves and **High Scores** opens the standings.

Move with the arrows. Hold a direction and press **Enter** to attack. Press **Esc** for the pause menu. Change **All Sound** or **Music**, look up the controls or check the standings. Press **Esc** to go back and **Esc** again to resume. Choose **Main Menu** and confirm to leave the current game.

See the [game rules](docs/gameplay/index.md) for attacks, enemies, checkpoints, the street route, scoring and sound.

## Credits

Choose **Credits** while the game loads, before Play or after quitting. The original title credits also appear during the opening.

| Bad Street Brawler · © 1987 Beam Software          | Bad Street Brawler Remade                                                  |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| **Programming** · Andrew Davie and David Pentecost | **Browser remake** · Alexandru Ciobanu with OpenAI Codex                   |
| **Art** · Russel Comte                             | **New illustrations** · Made with OpenAI ImageGen and adapted for the game |
| **Publisher** · Mindscape                          | **Font** · [Press Start 2P](assets/README.md#screen-text) by CodeMan38     |

## Punch Lab

Run `npm run lab` to open a separate [one-screen test street](examples/punch-lab/README.md). Spawn an opponent, pick an entrance and change your attacks while you play. The rubber chicken is off duty.

For longer streets, browse the [scenery catalogue](assets/graphics/panoramas/README.md) and [join sections in a street definition](docs/authoring-streets.md#the-picture).

## Author units and streets

The [unit skill](.agents/skills/authoring-units/SKILL.md) covers declarations, moves and [sprite checks](docs/authoring-units.md). Run `npm run --silent motion -- --unit player --move walk --at 500` for JSON measurements, contact sheets and the drawings around the heel plant. The [street skill](.agents/skills/authoring-streets/SKILL.md) covers encounter scripts, restart points and assembling scenery blocks.

The [UI skill](.agents/skills/authoring-ui/SKILL.md) covers menus, HUD, input and visual tests. The [gameplay skill](.agents/skills/verifying-gameplay/SKILL.md) and [test guide](docs/verifying-gameplay.md) show how to isolate one animation, fight, street or camera movement.

## Check it

Run `npm run verify` before every commit. The browser suite needs Chromium once: `npx playwright install chromium --only-shell`.

| Command                    | When                                                 | What it compares                                                                                      | Time          |
| -------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------- |
| `npm run test:gameplay`    | changing how the game plays                          | individual movements, attacks, street progress, camera and shake                                      | a few seconds |
| `npm run test:recordings`  | optional historical comparison                       | detailed old pictures and traces of actors, fights, props and schedules                               | about 10 s    |
| `npm run check:rules`      | after every edit of the game                         | every tape, once, against its baseline: state, random requests, clock, speaker, sound; no pixels      | 3 s           |
| `npm run verify`           | before every commit                                  | types, lint, format, gameplay, rules and standard tests including sprite alignment                    | about 1 min   |
| `npm run test:e2e:browser` | changes the browser sees: the page, resources, input | the shipped page in Chromium against the same game in Node ([the suite](tests/browser-e2e/README.md)) | about 1 min   |
| `npm run check:tools`      | changes of `tools/` or `tests/adapters`              | comparison gates, route search and the motion studio                                                  | about 1 min   |

GitHub Actions runs `verify` and the Chromium suite on every push and pull request.

## Where to go next

- **Change or add content** (a picture, a sound, a street, an enemy): [docs/README.md](docs/README.md) gives the reading order; [assets/README.md](assets/README.md) says where each file lives and how to add one.
- **Find your way in `src/`**: [the architecture tour](docs/architecture.md).
- **The scripts in `tools/`**: [tools/README.md](tools/README.md), including the baseline writer and the comparison between two builds.
- **What is replayed, and the approved departures**: the [coverage matrix](docs/evidence/replay-coverage-matrix.md) and [compatibility](docs/evidence/compatibility.md). The DOS original and the research that rebuilt it stay in the Git tag `dos-verification-v1`.
