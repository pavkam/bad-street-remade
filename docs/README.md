# Documentation

The repository skills [authoring-units](../.agents/skills/authoring-units/SKILL.md), [authoring-streets](../.agents/skills/authoring-streets/SKILL.md), [authoring-ui](../.agents/skills/authoring-ui/SKILL.md) and [verifying-gameplay](../.agents/skills/verifying-gameplay/SKILL.md) give the TypeScript patterns, validation commands and links to the detailed guides.

Start with the [game rules](gameplay/index.md) to understand how a game plays, from choosing a mode to finishing a street and earning a place on the score table. The guide also covers the music and how effects interrupt it.

[Everything has to be ridiculous](art-direction.md) is the art direction for the whole game, from a fighter's knees to the teeth in the stamina bars.

To change the game, read these guides in order.

1. [architecture.md](architecture.md): a tour of `src/` and a table of where each kind of content lives.
2. [../assets/README.md](../assets/README.md): where each picture and sound file lives, and the list for adding a sprite, a sound or a panorama.
3. [authoring-streets.md](authoring-streets.md), then [authoring-enemies.md](authoring-enemies.md): a street or an enemy of your own, each with a worked example under [examples/](../examples).
4. [Authoring a unit in motion](authoring-units.md) covers sprite alignment, previewing a local family, checking both directions and extracting drawings.
5. [Writing a sound](../src/sounds/README.md) shows how to combine parts for music and effects.
6. [Verify gameplay](verifying-gameplay.md) covers motion, player and enemy attacks, street events, camera movement and shake.
7. [Compatibility](evidence/compatibility.md) records approved departures. The [coverage matrix](evidence/replay-coverage-matrix.md) lists the replayed tapes. See also the [log of deleted code](evidence/removed-actor-routines.md).
