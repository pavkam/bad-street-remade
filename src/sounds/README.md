# The sounds of the game

Each file is one sound, named after it: the music of the streets (`street-theme.ts`) and the effects. An actor imports the sound it plays and passes it to `this.sound(jump)`; nothing registers it. The sound system that plays them is [`src/audio`](../audio/index.ts).

```ts
import { type GameSound, Strength } from './game-sound.js';
import { instrument, notes } from './notation.js';

export const whistle: GameSound = {
  name: 'whistle',
  strength: Strength.Bark,
  voices: [
    function* call() {
      yield instrument({ glide: 12 });
      yield* notes('C5/4~ G5/8 hold/4');

      for (let time = 0; time < 3; time++) {
        yield* notes('E5/2 G5/2');
      }
    },
  ],
};
```

- `strength`: an actor's sound is heard only over a weaker one. An equal one does not cut in. `Strength.Blow` is the weakest an effect can have and still be heard over the theme.
- `voices`: one to three scripts. Each yields what it plays next, as a move yields its frames, so repeats are loops and shared phrases are constants or functions. A voice that never returns plays until another sound takes over.
- **The first and the third voice are heard**, taking turns when both have something new. The second is kept in time (it can make the sound last longer) but is never heard.

## Notes

The tempo is 36 steps a second, two to a tick of the game.

| Written        | Played                                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `A4/7`         | A in octave 4 for seven steps; it falls silent on the last one.                                                                         |
| `A4/7~`        | The same, tied: it sounds through its last step, and the next note slides on from its pitch if the instrument has a glide.              |
| `A4/1`         | A note of one step, which has no silent end.                                                                                            |
| `hold/4`       | Four more steps of what went before: of a tied note its sound, of an ended one its silence. Its vibrato and glide go on.                |
| `instrument()` | Plays the notes as written. `transpose` adds octaves, `glide` slides to each tied note, `vibrato` swings around it, `stepped` in jumps. |

Pitches are C to B with sharps, octaves 0 to 7. `glide` and the `depth` of a vibrato are in pitch units a step: one is 0.061133012491096164 Hz, the smallest change of the original's speaker; a glide doubles with each octave up. An instrument stays with its voice until the next one. `instruments.ts` holds those more than one sound uses.

Every effect starts afresh, so it sounds the same whatever played before it, and a `hold` at its beginning is a rest. A vibrato begins halfway up its first swing; `begins: 'rising'` or `begins: 'falling'` starts it with a whole half cycle up or down, which decides whether a short sound climbs or sinks (`impactRise` climbs).

## The music

A track also says when it is first heard (`entersAfterSteps`: the title comes into the street theme 1160 steps in, as the original does), and how long it stays silent before that and after an effect (`pauseSteps`).

## The impact

The noise of a frame that shakes is no sequence of notes: `impact.ts` gives its length and its texture.

## Checking a change

`npm run build`, then `node --test tests/audio-cues.test.mjs tests/sound-cue-catalog.test.mjs`. Every shipped sound is held to the [recordings of the original](../../tests/audio-cues/README.md): pitch, timing, each request to the output, every loop, and every pair of sounds cutting across each other. A new sound is in none of them, so no test of theirs fails. A word that is no note throws where the voice reaches it, so play a new sound through in a test.

Where the game's sound departs from the original on purpose is in [compatibility results](../../docs/evidence/compatibility.md#approved-departures-from-the-original): the blows are heard, for one. The recordings are compared with those departures taken back (`tests/adapters/recorded/recorded-sound.mjs`), and the departures have their own test (`tests/sound-departures.test.mjs`).
