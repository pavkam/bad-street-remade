# The sounds of the game

Each file is one sound: the music of the streets (`street-theme.ts`), the noise of a frame that shakes (`impact.ts`) and the effects. `index.ts` gives them all. A unit plays one with `this.sound(jump, SoundPriority.jump, 'the player jumps')`. The sound system that plays them is [`src/audio`](../audio/index.ts).

```ts
import { Track } from '../audio/index.js';

/** The referee whistles. */
export const whistle = new Track([
  function* (composer) {
    composer.slide(12);
    yield composer.C5(4, { tied: true });
    yield composer.G5(8);
    yield composer.hold(4);

    for (let time = 0; time < 3; time++) {
      yield composer.E5(2);
      yield composer.G5(2);
    }
  },
]);
```

A sound says only how it sounds. Which one cuts across which is for who plays it: the priority is a number given to the sound system with the sound ([`sound-priority.ts`](../units/sound-priority.ts) has the game's), and a sound is heard only over one of a lower priority. The reason beside it is for people: `audio.reason` says why what plays was asked for.

## Voices

A track is one voice or two, which play at the same time, like the hands of a pianist. Each is a generator that yields its notes one after the other, as a move yields its frames, so a repeat is a loop and a phrase played twice is a function. A voice that never returns plays until another sound takes over.

The output sounds one tone at a time, as the speaker of the original did. **Both voices are heard**, taking turns when both have something new. A voice with nothing to play is `() => []`.

The original wrote a third voice between the two, which its speaker never played. The game does not have it; its notes are kept as evidence in [`tests/audio-cues/inner-voices.mjs`](../../tests/audio-cues/inner-voices.mjs).

## The composer

The tempo is 36 steps a second, two to a tick of the game. What takes time is yielded:

| Written                          | Played                                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `composer.A4(7)`                 | A in octave 4 for seven steps; it falls silent on the last one, unless one step is all it has.                   |
| `composer.CSharp5(7)`            | C sharp in octave 5. There is a method for every note, from `C0` up.                                             |
| `composer.A4(7, { tied: true })` | It sounds through its last step, and with a slide the next note goes on from its pitch.                          |
| `composer.hold(4)`               | Four more steps of what went before: of a tied note its sound, of an ended one its silence. Its vibrato goes on. |
| `composer.rest(4)`               | Silence. After a tied one a slide comes up from the lowest pitch.                                                |

What takes no time is only called, and holds for the notes after it:

| Written                                              | From here on                                                                                                                                                                                                                                                    |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `composer.slide(12)`                                 | The pitch slides to a note after a tied one, by so many pitch units a step, doubled with each octave up.                                                                                                                                                        |
| `composer.vibrato({ depth: 40, halfCycleSteps: 3 })` | The pitch swings around the note, `depth` units a step, and turns round every `halfCycleSteps`. `stepped` makes it jump. `begins` starts it with a whole half cycle up (`'rising'`) or down (`'falling'`), which decides whether a short sound climbs or sinks. |
| `composer.plain()`                                   | No slide and no vibrato.                                                                                                                                                                                                                                        |

A pitch unit is 0.061133012491096164 Hz, the smallest change of the original's speaker. From octave 8 up a note is too high for the range and folds back into it, lower; the falling effects of the original are made of that (`granny-turn.ts`).

Every effect starts afresh, so it sounds the same whatever played before it.

## The music

Music also says, after its voices, when it is first heard (`entersAfterSteps`: the title comes into the street theme 1160 steps in, as the original does), and how long it stays silent before that and after an effect (`pauseSteps`).

## The impact

The noise of a frame that shakes is no sequence of notes: `impact.ts` gives its length and its texture.

## Checking a change

`npm run build`, then `node --test tests/audio-cues.test.mjs tests/sound-cue-catalog.test.mjs`. Every shipped sound is held to the [recordings of the original](../../tests/audio-cues/README.md): pitch, timing, each request to the output, every loop, and every pair of sounds cutting across each other. A new sound is in none of them, so no test of theirs fails. The compiler knows every note there is, and the linter reports one that is not yielded.

Where the game's sound departs from the original on purpose is in [compatibility results](../../docs/evidence/compatibility.md#approved-departures-from-the-original): the blows are heard, for one. The recordings are compared with those departures taken back (`tests/adapters/recorded/recorded-sound.mjs`), and the departures have their own test (`tests/sound-departures.test.mjs`).
