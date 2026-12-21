---
name: authoring-sounds
description: Compose, edit or audition Bad Street music and sound effects. Use for the street theme, JSON scores, pitch bends, waveforms, impact noise, and how the tune ducks under effects. Use it to diagnose missing hits, stuck loops and music that restarts.
---

# Author music and sound effects

Work from the repository root. Make the fight sound like a turn in the tune. Borrow a rhythm, an interval or a voice from the music and exaggerate it at the moment of contact. Keep the [slapstick](../../../docs/art-direction.md) short enough to hear the next move. Before changing an existing cue, capture where it starts, what sounds with it and where the music comes back.

## Write the music

Follow the [street theme](../../../src/sounds/street-theme.ts). Its parts are accompaniment, bass and melody, in that order. Each part is a fresh generator of [instructions](../../../src/audio/index.ts). Reuse phrases with `yield*`. Give each repeating part its own loop. For example, these two parts meet again after 16 musical steps.

```ts
import { play, rest, track } from '../audio/index.js';

export const alleyTheme = track(
  [
    function* () {
      for (;;) {
        yield play('C4', 111);
        yield play('D#4', 111);
        yield play('G4', 111);
        yield rest(111);
      }
    },
    function* () {
      for (;;) {
        yield play('C3', 222);
        yield play('G2', 222);
      }
    },
  ],
  { pauseMs: 417 },
);
```

Write positive durations in milliseconds. The score runs on the fixed steps of the [synthesizer](../../../src/audio/synthesizer.ts). Each instruction rounds independently to the nearest step, with a minimum of one. Count rounded steps when lining up phrases. Two steps make one [audio tick](../../../src/audio/time.ts). Use `hold` to carry a note without striking it again and `legato: true` to sound through the last step of a longer note.

The [game](../../../src/game/game.ts) enqueues the theme once. The [lobby](../../../src/lobby/lobby.ts) starts it after the splash. The shipped `entersAfterMs: 32222` advances the parts silently into the refrain. Preserve that entrance and the shared position across the title, menu and streets. Calling `enqueue` again creates fresh parts.

## Fighting sounds are percussion

Hits, grabs, swishes and falls are layered patches: see [writing a sound](../../../src/sounds/README.md#percussive-sounds). They mix over the theme and ignore priority. The pitched rules below apply to the jump, Granny's sounds, the award and the theme.

## Write a pitched effect

Write pitched effects in [effects/](../../../src/sounds/effects/). The shipped ones are the jump, Granny's two sounds and the award chord. This hit answers the climb above with a quick drop from G to C. The second part gives it a short bass accent.

```json
{
  "bendMs": 16,
  "parts": [
    {
      "wave": "square",
      "notes": [
        { "note": "G4", "ms": 56, "legato": true },
        { "glideTo": "C4", "ms": 167 }
      ]
    },
    { "wave": "triangle", "notes": [{ "note": "C3", "ms": 111 }] }
  ]
}
```

- Match voices by position. A pitched effect has oscillators of its own in the [browser](../../../src/audio/browser-audio-sink.ts), and on entry `bendMs` slides them out of the notes the theme is playing into the effect's first notes, within one tick (about 55.56 ms). Zero gives a straight attack. A part coming out of silence starts directly. Try the hit during the example's rest and during its climb.
- Use `glideTo` for movement inside the effect. The entry bend changes the sound without adding a score step. Choose `square`, `triangle`, `sawtooth` or `sine` per part. Leave `notes: []` for a silent slot when a later part needs to keep its place. See [notes, repeats and vibrato](../../../src/sounds/README.md#notes-and-timing). Let Web Audio generate and mix the waves.
- Create `src/sounds/effects/<effect>.json` and `src/sounds/<effect>.ts` with the same base name. For this example use `alley-hit` and follow [jump.ts](../../../src/sounds/jump.ts). Export `alleyHit = effect(score)` once and re-export it through [the sound index](../../../src/sounds/index.ts). Keep the score independent of who requests it.

## Play effects over the tune

Call `actor.sound(alleyHit, SoundPriority.blow, 'the glove connects')` where the move connects. Follow [the player](../../../src/units/player.ts) for the distinction between swinging and landing a blow. Keep one [named priority](../../../src/units/sound-priority.ts) per effect and a reason at each call. Preserve the order and timing of requests.

- The [synthesizer](../../../src/audio/synthesizer.ts) carries the theme on at its own tempo while a pitched effect plays, and the [sink](../../../src/audio/browser-audio-sink.ts) ducks it. Only a strictly higher priority replaces a pitched effect. The winner starts fresh. Interrupted and rejected cues never queue. A granny turning during a jump is not heard. The theme's opening wait belongs to the first entrance.
- Give struck or plucked parts a `decayMs`. For a sweep, set `sustainMs` to hold full volume before the fade and `portamentoMs` to glide between successive pitches. Compare [knockback](../../../tests/audio-cues/retired-cues/knockback.json) with the [Thug’s thrust](../../../tests/audio-cues/retired-cues/thug-middle-strike.json). Check the volume of every audio tick with the bass attenuated. A quiet bass part can reserve the speaker while sounding silent on a laptop. Check the first resumed chord and try two cuts back to back.
- A part plays `notes` once, then repeats its optional `loop`. Plan how every loop ends. Percussion has no priority: it mixes with everything. The [held strike](../../../src/sounds/effects/held-strike.json) patch has `"loop": true` and rings while it keeps being asked for. The player stops it with `audio.stop(heldStrike)` before the [finale](../../../src/sounds/effects/held-strike-finale.json), or when the hold breaks, and it also ends by itself when the requests stop. Reserve `playMusic()` for deliberate cancellation. Check the [extra-life exception](../../../docs/gameplay/music/effects.md#the-award-chord) before changing awards.
- The [short impact](../../../src/sounds/effects/impact.json) belongs to a screen shake. `playNoise(impact)` sounds over the other voices. It keeps the selection and priority intact. Its duration affects the shake and it consumes a random draw per pulse, shared with gameplay.

## Listen and verify

Every cue has a [fingerprint](../../../tests/sound-fingerprints/) that the browser suite compares with what the game renders, and every game event has its cues listed in [sound-events.test.mjs](../../../tests/sound-events.test.mjs). After an intended change to a score, a patch, the sink or the synthesizer, run `npm run sounds:update` and review the diff: only the cues you meant to change should move. Never update to make an unexplained failure pass. See [keeping sounds as they are](../../../src/sounds/README.md#keeping-sounds-as-they-are).

Run `npm run lab` and open [Sound Check](http://127.0.0.1:8088/#sound). It lists exported pitched effects and starts with the street theme. To audition the example pair in a scratch worktree, create `src/sounds/<theme>.ts` using `alley-theme` as the base name, export `alleyTheme` through the same index and enqueue `sounds.alleyTheme` in [Sound Check](../../../examples/punch-lab/sound-check.ts) before building the lab.

Play the theme, trigger the effect at several points and compare the bend with zero. Try **Impact** during a move and **Release** during a looping sound. **Save JSON** downloads the selected score. Replace the matching file and rebuild to use the edit. The [lab](../../../examples/punch-lab/README.md#hear-a-move-over-the-music) allows retriggering for audition. Check real priorities in play.

```sh
npm run build
node --test tests/effect-scores.test.mjs tests/audio*.test.mjs tests/sound*.test.mjs
```

Compare the same input, clock and random choices before and after. Check [pitch, silence and song position](../../../tests/effect-scores.test.mjs) separately from [audible bends and noise](../../../tests/browser-e2e/audio.spec.mjs). Try **F2** with effects still playing and **F1** for all sound. Cover new sounds in the [catalog](../../../tests/sound-cue-catalog.test.mjs) and [lab](../../../tests/browser-e2e/punch-lab.spec.mjs) without rewriting the [independent audio evidence](../../../tests/audio-cues/README.md). Follow the [project checks](../../../AGENTS.md#verification).
