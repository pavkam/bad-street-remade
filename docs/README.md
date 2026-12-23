# Documentation

Start with the [game rules](gameplay/index.md) for controls, fights, street progression, scoring and sound. The [architecture tour](architecture.md) maps those rules to the code.

## Guides and agent skills

| Task                                  | Guide                                                                                                                | Agent skill                                                         |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Write a unit, its moves and reactions | [Unit declarations and scripts](authoring-enemies.md) · [Sprite alignment and motion](authoring-units.md)            | [authoring-units](../.agents/skills/authoring-units/SKILL.md)       |
| Design a street and its scenery       | [Street scripts and checkpoints](authoring-streets.md) · [Scenery catalogue](../assets/graphics/panoramas/README.md) | [authoring-streets](../.agents/skills/authoring-streets/SKILL.md)   |
| Change controls, menus or HUD         | [Art direction](art-direction.md) · [Browser and visual checks](../tests/browser-e2e/README.md)                      | [authoring-ui](../.agents/skills/authoring-ui/SKILL.md)             |
| Compose music or an effect            | [Writing a sound](../src/sounds/README.md) · [Music and interruptions](gameplay/music/index.md)                      | [authoring-sounds](../.agents/skills/authoring-sounds/SKILL.md)     |
| Check behavior after a change         | [Focused gameplay tests](verifying-gameplay.md) · [Test suites](../tests/README.md)                                  | [verifying-gameplay](../.agents/skills/verifying-gameplay/SKILL.md) |

Use the [asset guide](../assets/README.md) for picture formats and locations, the [tools guide](../tools/README.md) for builds and previews, and [Punch Lab](../examples/punch-lab/README.md) for a one-screen fight, the animations and the sounds.

## Publishing

[Game verification](../.github/workflows/verify.yml) publishes the game after the standard checks and Chromium pass on `main`. To publish the current version again, choose **Actions → Game verification → Run workflow** and select `main`. The game's one address is [pavkam.dev/bsb](https://pavkam.dev/bsb/), a page of the main site that shows this build in a frame and carries the same icons and card. The project's own Pages address only holds the files and sends visitors there. Keep asset paths relative to the document so they work locally and in the project's folder.
