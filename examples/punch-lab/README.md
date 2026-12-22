# Punch Lab

A one-screen practice street with a spring-loaded boxing glove, two volunteer pigeons and a rubber chicken that has firmly declined to spar.

Run `npm run lab` from the repository root and open [Punch Lab](http://127.0.0.1:8088/). To build without starting the server, use `npm run build:lab`. Run `node tools/build/serve.mjs` from the repository root to serve that build, then open [the lab page](http://127.0.0.1:8088/dist/punch-lab.html). The usual `npm start` builds this page beside the campaign: hold **Control** and press **F1**, or the key left of **1**, on the game's page to come here, or add `#lab` to its address. Nothing on that page says so. **Back to the game** at the top of the lab's settings returns, and so do the same keys. The lab and the game take each other's place in the browser's history, so the browser's Back button never leads into the lab again.

1. Click **Start lab**. Choose an opponent and an entrance, then **Spawn**. You can queue someone during the opening. The street admits them on a game turn when there is room. A second request never replaces a waiting volunteer.
2. Select a move for **Up**, **Forward**, **Back** or **Up + fwd**. Press the corresponding arrows with **Enter** in the ring. Forward follows the player’s facing. Down always grabs low. Release the keys between attempts. A change takes effect on the next eligible attack and lets the current move finish.
3. **End run** clears the ring and waiting list. **Restart** keeps the menu selections. Reload the page to restore the initial settings.

If the fighter keeps moving after you release a key, click the ring. This clears all held controls without ending your run. The game also releases the controls when you leave the ring to change a setting or switch tabs.

The ring stays on one screen. The camera follows jumps vertically and the ring stays open when empty. The ordinary rules for fighting, space, lives and the clock still apply. Invisible Shorty really is invisible. Watch for the drop.

## Hear a move over the music

Open [Sound check](http://127.0.0.1:8088/#sound) before a run. Click **Play theme**, wait for the tune, then **Trigger**. The theme plays on under the sound, turned down for the long ones. Compare **Low hit**, which is [percussion](../../src/sounds/README.md#percussive-sounds), with **Granny projectile**, which is pitched: the part selectors change its waveforms. **Level** raises or lowers either kind.

Try **Held strike** and click **Release** to let the music swell back. **Impact** plays the short burst from a screen shake. **Stop**, **Close** or Escape ends the audition.

The lab remembers edits to each effect until you reload. **Reset effect** restores just the selected one. **Save JSON** downloads its full [score](../../src/sounds/README.md). To use it in the game, replace the matching file in [effects/](../../src/sounds/effects/) and run `npm run sounds:bake`, which makes its recording again.

## Try a new unit or move

Edit [settings.ts](settings.ts), then rebuild. Import a [declared enemy](../../docs/authoring-enemies.md) and add it to `opponents` under the name you want in the menu. Its own definition supplies valid entrances, companions and poses. Add a [player action](../../docs/authoring-streets.md#choosing-attacks) to `moves` by name. Use `settings` for starting bindings, time, reach and momentum.

The [page](page.ts) starts a single session using the browser host. The [street](street.ts) takes spawn requests through the same encounter script as a campaign street. The menu never places units directly. The lab has no slot in the campaign or its high scores.

After building, run `node --test tests/punch-lab.test.mjs` to exercise every configured entrance and binding. The [browser test](../../tests/browser-e2e/punch-lab.spec.mjs) uses the separate page and its real controls.
