# Punch Lab

A one-screen practice street with a spring-loaded boxing glove, two volunteer pigeons and a rubber chicken that has firmly declined to spar.

Run `npm run lab` from the repository root and open [Punch Lab](http://127.0.0.1:8088/). To build without starting the server, use `npm run build:lab`. Run `node tools/build/serve.mjs` from the repository root to serve that build, then open [the lab page](http://127.0.0.1:8088/dist/punch-lab.html). The usual `npm start` builds this page beside the campaign.

## Come and go

Nothing on the game's page mentions the lab or god mode. The tester's keys are these. Where a keyboard or a system keeps F1 for itself, the key left of **1** does the same.

| Keys                  | On the menu   | During a street                | In the lab          |
| --------------------- | ------------- | ------------------------------ | ------------------- |
| **Ctrl + Shift + F1** | Opens the lab | Switches [god mode](#god-mode) | Returns to the game |
| **Ctrl + F1**         | Opens the lab | Opens the lab                  | Returns to the game |

The address works too: `#lab` opens the lab, `#god` starts the game in god mode and `#god-7` puts the menu on stage 7 as well. The lab and the game take each other's place in the browser's history, so the browser's Back button never leads into the lab again.

### God mode

In god mode the lives never run out: whoever goes down starts again at the last restart point. The menu offers all fourteen stages, and leaving a street for the menu asks no questions. Blows, stamina and the clock follow the ordinary rules. The panel says **GOD MODE** where the lives are counted, and the menu says it at the top. It lasts until it is switched off, through reloads and visits to the lab.

**Streets** in the lab shows every stage. Click one, and the game opens in god mode with that stage on its menu.

## Fight

1. Click **Start lab**, click a volunteer, then send him in **From left** or **From right**. A side he never uses stays off. You can queue someone during the opening. The street admits him on a game turn when there is room. A second request never replaces a waiting volunteer.
2. Press an arrow with **Enter** in the ring. The pictures under **Direction + Enter** show what each one gives. Click a picture to choose another move, or take all the moves of a stage from **Moves of**. Forward follows the player's facing. Down always grabs low. Up and forward together is no move of its own: he leans into the jump kick where Up has it, as on stages 5, 13 and 14. A change takes effect on the next eligible attack and lets the current move finish.
3. **End run** clears the ring and the waiting list. **Restart** keeps your choices. Reload the page to restore the initial settings. God mode is on in the lab until you click its switch under the ring.

Clicking a picture returns the keys to the ring. If the fighter keeps moving after you release a key, click the ring. This clears all held controls without ending your run.

The ring stays on one screen. The camera follows jumps vertically and the ring stays open when empty. The ordinary rules for fighting, space and the clock still apply. **Bomb drop** brings a bomb, or now and then a heart, with nobody to be seen.

## Watch the animations

**Animations** shows the brawler and every volunteer: on the street, on the receiving end of each move, and all their drawings side by side. Pause, step one picture at a time or slow it down. A move that finds nobody says how often the lab tried it: the volunteer shrugs it off, or he is too quick for a brawler who stands still, as Biker mostly is. A run in the ring waits at its pause menu meanwhile.

These clips are not drawn for the lab. [clips.ts](clips.ts) plays each one in a hidden game by the real rules and keeps what it would have shown and played, so a change to a move, a reaction or a drawing shows here after a build. Some volunteers step back from a move they see coming; the lab then lets them start a blow of their own first.

The marks over the position show where a sound begins, and the lamps below name each sound and light up as it plays. Turn on **Sound** to hear them.

## Hear a move over the music

[Sounds](http://127.0.0.1:8088/#sound) plays every effect of the game with the attack that makes it, on the picture it belongs to.

1. Pick a fighter to list his sounds, each with what he does to make it. What nobody else is heard doing comes first. A sound he makes in two ways is listed twice.
2. Click one to watch and hear it. If you came straight to this address, the browser stays silent until your first click. You hear only the sound you picked; the others in the scene are struck out. Turn off **Only this sound** to hear them all. The lamps show which one is playing. **Repeat** plays the moment over and over, and slowing it down leaves the sounds as they are.
3. Turn on **Street theme** to hear how it sits over the tune, which is turned down for the long ones. **Hear it** plays it without the scene. A held one, like **Fight cloud**, goes on until you click **Let go**.

**Level** raises or lowers any sound. **Purse throw** is pitched, so its parts can also change their waveforms. **Heavy punch** is [percussion](../../src/sounds/README.md#percussive-sounds), which is shaped in its file. The scene plays again with each change, and Animations plays the change too. A pencil marks what you have changed. The lab remembers it until you reload, and **Reset** puts the game's own sound back.

**Save JSON** downloads the full [score](../../src/sounds/README.md). To use it in the game, replace the matching file in [effects/](../../src/sounds/effects/) and run `npm run sounds:bake`, which makes its recording again.

[sound-scenes.ts](sound-scenes.ts) finds the moments by going through what everybody does. An attack that depends on chance or on how the streets send somebody in has a line of its own there. The test fails for a sound without a moment.

## Try a new unit or move

Edit [settings.ts](settings.ts), then rebuild. Import a [declared enemy](../../docs/authoring-enemies.md) and add it to `opponents` under the name you want on its picture. The picture, the entrances and the clips follow from its definition. Add a [player action](../../docs/authoring-streets.md#choosing-attacks) to `moves` by name. Use `settings` for starting bindings, time, reach and momentum.

The [page](page.ts) starts a single session using the browser host. The [street](street.ts) takes spawn requests through the same encounter script as a campaign street. The menu never places units directly. The lab has no slot in the campaign or its high scores.

After building, run `node --test tests/punch-lab.test.mjs` to exercise every configured entrance and binding. The [browser test](../../tests/browser-e2e/punch-lab.spec.mjs) uses the separate page and its real controls.
