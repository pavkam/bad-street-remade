# Writing a sound

Which event asks for which sound is listed in [Sounds](../../docs/gameplay/music/effects.md#what-you-hear-when).

## Scores and recordings

The music is performed live from its [score](street-theme.ts). The effects are recordings: each cue plays a WAV file in [assets/sounds](../../assets/sounds) that was made from its score in [effects/](effects/). After editing a score, make its recording again:

```sh
npm run sounds:bake
```

[The tool](../../tools/audio/bake.mjs) works out every sample by arithmetic, with seeded noise, so the same scores always give the same files. `npm run check:tools` fails when a recording is not what its score gives. The page carries the recordings inside its bundle and reads them all when the sound first opens, so no cue waits for a file. If one is damaged, the browser console names it and every other sound still plays.

A cue sounds the moment it is asked for and is the same every time: nothing in it follows the tune. The scores are not part of the page, except in the [Punch Lab](../../examples/punch-lab/README.md).

## Percussive sounds

Fighting sounds are **patches**: a JSON file with a list of `layers` that start together, rendered by [percussion.ts](../audio/percussion.ts). A layer is a `sine`, `triangle`, `sawtooth`, `square` or `noise` wave with a `level` and a `decayMs`. Oscillators take `hz` and may glide `toHz` over `sweepMs`. Optional `delayMs`, `attackMs`, `holdMs`, `curve` and `drive` shape it, and `filter` (`lowpass`, `highpass` or `bandpass` with `hz`, `toHz` and `q`) colours it. `gainDb` balances the whole sound.

## The mix

Every cue asked for plays to its end, each request on voices of its own, beside earlier strikes of the same cue. Priority only decides loudness. While a cue sounds, the music and every cue of a lower priority are turned down by its `duckDb` decibels, at most as far as the strongest one above them asks, and swell back after it. Nothing is silenced, turned away or cut off.

Everything then sums into the master bus of the [sink](../audio/browser-audio-sink.ts): 2 dB of headroom, a compressor that limits from -6 dBFS (fast attack, 100 ms release), and a safety curve that keeps a transient below 0.97. A lone sound never reaches the limiter. A crowded moment is turned down as a whole instead of distorting.

| Priority | Cues                                                                                     | Turns what lies under it down by |
| -------- | ---------------------------------------------------------------------------------------- | -------------------------------- |
| 2        | `HIT`: the blows and other short sounds of the fight, and the shake                      | 4.5 dB                           |
| 1        | `TUNE`: Granny's two sounds, the overhead hold, jump, fall, engine and the award fanfare | 8 dB                             |
| 1        | `STEP`: the bulldog's paws, claws and leap, which come again and again                   | nothing                          |
| 0        | the music                                                                                |                                  |

Say where a cue sits when it is exported, with [`cue('punch', HIT)`](effects/cue.ts). [sound-mix.test.mjs](../../tests/sound-mix.test.mjs) pins the ranks. A cue holds the mix down while it is louder than a tenth of its peak, a loop until it is stopped. A duck of 6 dB or more also takes the highest overtones off the music. The sink allows 48 strikes at once, far more than a fight asks for, and fades out the oldest beyond that.

A cue with `loop: true`, like the [fight cloud](fight-cloud.ts), repeats while it keeps being requested. Its recording must begin and end in silence, or at the same level, so that the join is not heard.

A thump is a sine gliding down, its bite a few milliseconds of band-passed noise. A cue that told the player something by its pitch keeps that line as oscillator layers over the thump. The tests hold a patch under 750 ms unless it is named as longer. Keep part of every hit above 300 Hz so a laptop speaker plays it. `node tools/audio/percussion-levels.mjs` lists each recording's length, level and share above 300 Hz. The theme's loudest tick is about -23 dB at the output.

## Pitched sounds

The rest of this page describes the pitched scores: the theme, the jump and Granny's two sounds. The examples of hits are now [test evidence](../../tests/audio-cues/retired-cues/index.mjs).

The [authoring-sounds skill](../../.agents/skills/authoring-sounds/SKILL.md) pairs a looping tune with a hit that answers it and shows how to check the return to the music.

Run `npm run lab` and open [Sounds](http://127.0.0.1:8088/#sound) in [Punch Lab](../../examples/punch-lab/README.md#hear-a-move-over-the-music). Watch the attack that makes the sound over the theme, tune its level and waveforms, then save the score. Replace the matching file in [effects/](effects/) or edit the notes there directly, then run `npm run sounds:bake`.

The [punch](../../tests/audio-cues/retired-cues/punch.json) has one part.

```json
{
  "parts": [
    {
      "wave": "triangle",
      "decayMs": 110,
      "notes": [
        { "note": "G6", "ms": 56, "legato": true },
        { "glideTo": "G6", "ms": 222, "cents": -45.94 }
      ]
    }
  ]
}
```

All parts start together. Read each part from top to bottom. In the [jump](effects/jump.json), the first part glides up from D2, the second from D5, and the third jumps straight from D1 to G2. Add as many parts as needed. Empty notes preserve a silent part. The last sounding part determines when the effect ends.

The game and Punch Lab use [the same music rate](../parameters.ts) to play the street theme at the pace set by `PLAYBACK_BPM`, a little slower than the score is written. The [synthesizer timer](../audio/synthesizer.ts) changes pace only while the music plays. The entry position, opening pause and effect durations use the written time.

## How a pitched effect is performed

[performance.ts](../audio/performance.ts) performs a pitched score into its recording. Each part can choose a `square`, `triangle`, `sawtooth` or `sine` wave. Set `portamentoMs` to smooth pitch changes on a sounding part. Each transition must fit in one audio tick (about 56 ms). Set `gainDb` (within 12 dB) to balance the whole effect against the others and the tune; measure it with `node tools/audio/balance.mjs`. A part entering after a rest starts directly on its new pitch.

Give a part a positive integer `decayMs` for a percussive sound. Its gain falls linearly to zero. A pitch change carries the fade forward. A new effect or a return from a rest starts it again. Omit the field or use zero to sustain the part.

For a moving sound, set `sustainMs` on the score to keep the attack at full volume before each part fades. In [knockback](../../tests/audio-cues/retired-cues/knockback.json), the original C1 and C4 notes are much shorter on paper. In the browser they sound together for 35 ms at full volume and fade over 20 ms. The fourth part rests for that first tick, then slides from A4 through B3 toward C3. Giving the slide the full volume of the hit makes it audible on small speakers.

The [Thug’s thrust](../../tests/audio-cues/retired-cues/thug-middle-strike.json) starts with a sharp square wave. The fourth part rests briefly, then answers with a rounder descending triangle wave. The [wider slash](../../tests/audio-cues/retired-cues/thug-outer-strike.json) gives both parts longer to sound.

Effects mix with each other over the theme: see [the music rules](../../docs/gameplay/music/index.md#what-happens-during-a-fight). Asking again for an effect that is still sounding adds another beside it, and `stop` ends them all. Once it has rung, what lay under it swells back. The opening pause only applies when queuing music. The [short impact](effects/street-shake.json) that accompanies a screen shake sounds over everything else.

The player starts the [headbutt](../../tests/audio-cues/retired-cues/headbutt.json) at contact and releases it when the impact pose ends, even if the move is interrupted.

## Notes and timing

| Event                            | What it does                                                 |
| -------------------------------- | ------------------------------------------------------------ |
| `{ "note": "C#4", "ms": 250 }`   | Play C sharp for a quarter second.                           |
| `{ "glideTo": "G4", "ms": 500 }` | Slide from the current pitch to G4 over half a second.       |
| `{ "note": "rest", "ms": 100 }`  | Silence this part for 100 ms.                                |
| `{ "note": "hold", "ms": 100 }`  | Continue the preceding note or silence without a new attack. |

- Durations round to the nearest of the fixed musical steps of the [synthesizer](../audio/synthesizer.ts), with a minimum of one step. Longer notes release on their last step. Use `"legato": true` to sound through that step.
- `cents` tunes the target pitch. A semitone is 100 cents. Negative values lower the pitch. Use `overMs` to end a glide early and sustain its target. The [turn](effects/purse-spin.json) preserves a high sweep that folds through the pitch range three times with `wraps`. Its hold uses `on` to settle on a new pitch.
- `times` repeats a note a fixed number of times, as in the [knockdown](../../tests/audio-cues/retired-cues/knockdown.json). A part with a `loop` plays its `notes` once and repeats the loop for ever. Only the archived [held strike](../../tests/audio-cues/retired-cues/held-strike.json) has one: a recording needs a score that ends.
- `vibrato` names a [preset](effects/vibrato.json). `stepHz` is the pitch change each step and `periodMs` is the duration of a full swing. `begins` can set its initial direction to `rising` or `falling`. `stepped` publishes changes halfway through and at the end of each half cycle. `pullHz` draws the pitch back toward the note each step, doubling for each octave above zero.

## Keeping sounds as they are

Five checks make a lost or changed sound fail by name.

- [What asks for a sound](../../tests/sound-events.test.mjs): one table of game events and the exact cues each asks for. It runs in `npm run verify`. Every request in `src/units` and `src/game` needs an event there.
- [That a recording is what its score gives](../../tests/tools/bake.test.mjs), and [that the page carries it](../../tests/recordings.test.mjs) whole, in range and without a click at either end or at the join of the loop.
- [What each cue sounds like](../../tests/browser-e2e/sound-fingerprints.spec.mjs): every cue played by the live synthesizer and browser sink, alone and over the theme, and compared with a file in [sound-fingerprints/](../../tests/sound-fingerprints/): length, peak, loudness over time, onsets, spectral centroid, band energies and pitch. A silent cue, or one lost under the theme, fails too. It runs in `npm run test:e2e:browser`.
- [What is heard in a fight](../../tests/browser-e2e/live-sound.spec.mjs): the shipped game played at its own speed on [small streets of its own](../../tests/browser-e2e/live-sound/page.mjs), with a meter on each cue. Everything asked for must start and last as long as it does alone, the levels under it must come back, and the granny must be heard on every turn. It takes about two minutes and runs last in `npm run test:e2e:browser`.
- [That the two lists agree](../../tests/sound-fingerprint-files.test.mjs): every exported cue has a fingerprint.

Each file also holds the cue's mix over the theme, so a change to the theme or the sink moves every fingerprint.

A test run never writes a fingerprint. After an intended change run `npm run sounds:update`, listen to the sound and commit the files with it: their diff is the record of what changed. Update only for changes you meant to make.

## Adding and checking a sound

For a new effect, copy [jump.ts](jump.ts) and its JSON under new names. Export it from [index.ts](index.ts), add its score to [scores.ts](effects/scores.ts) and run `npm run sounds:bake`. A unit can request it with `actor.sound(jump, 'the player jumps')`. Reasons belong to callers. A unit kept outside the game can do without a recording: [the Stomper](../../examples/stomper/stomper.ts) has its stamp worked out from a score when it first sounds, with `renderedCue`.

The [score reader](effects/index.ts) checks every note and uses the same `play`, `glideTo`, `rest` and `hold` instructions as the theme. After building, run `node --test tests/effect-scores.test.mjs tests/audio*.test.mjs tests/sound*.test.mjs` to check the [recordings](../../tests/audio-cues/README.md), timing, looping and stopping. Run `npm run test:e2e:browser` to check playback in Chromium. The [audio tests](../../tests/browser-e2e/audio.spec.mjs) play every cue and check that it is heard over the tune, repeats identically, ends without a click and leaves the tune as it was.
