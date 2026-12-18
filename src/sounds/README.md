# Writing a sound

Each file describes one sound. Here is [the jump](jump.ts).

```ts
import { glideTo, play, track } from '../audio/index.js';

export const jump = track([
  function* () {
    yield play('D2', 28);
    yield glideTo('E3', 1000, { cents: -34 });
  },
  function* () {
    yield play('D5', 28, { legato: true });
    yield glideTo('B5', 1000, { cents: 37.2 });
  },
  function* () {
    yield play('D1', 28);
    yield play('G2', 1000);
  },
]);
```

Read each part from top to bottom. The first plays D2 for 28 milliseconds, then glides for one second to a pitch 34 cents below E3. The second glides from D5 to just above B5. The third jumps straight from D1 to G2. All three start together.

Each function is a `Part`. Its `Channel` keeps track of the current pitch and the time remaining. The synthesizer starts each part afresh whenever the effect starts. Each `yield` gives it the next instruction and waits for that instruction to finish. Use a loop for a repeated phrase, or `for (;;)` for a sound that continues until the game stops it. A track needs at least one part. Add as many as you need. The last part to finish determines when the track ends.

The browser gives each part its own oscillator. A rest silences just that part. The parts you hear share the available volume equally. In a few original effects, `() => []` preserves an empty first part so the other parts keep their positions in the score.

## Notes and timing

| Instruction                | What it does                                                                   |
| -------------------------- | ------------------------------------------------------------------------------ |
| `yield play('C#4', 250)`   | Play C sharp in octave 4 for a quarter second.                                 |
| `yield glideTo('G4', 500)` | Move from the current pitch to G4 over half a second.                          |
| `yield rest(100)`          | Start a silence lasting 100 ms.                                                |
| `yield hold(100)`          | Continue the previous sound or silence for 100 ms without striking a new note. |

Write durations in milliseconds. The game takes 36 musical steps per second, so it rounds each duration to the nearest step, with a minimum of one. Both 20 ms and 28 ms take one step. A longer note releases on its last step. Use `{ legato: true }` to keep it sounding through that step.

A glide names the pitch it reaches. The original jump ran out of time on the way to G3. Its last pitch was 34 cents below E3 on the game's scale, so we write `glideTo('E3', 1000, { cents: -34 })`. A semitone is 100 cents. Positive values raise a note and negative values lower it.

## Special effects

Import `play`, `glideTo`, `hold` and `rest` as needed from [the audio module](../audio/index.ts). Each returns one `Instruction`. Options apply to that instruction alone. To reuse a vibrato, give it a name and pass it to each note that needs it.

```ts
const vibrato = { depth: 48, periodMs: 167 };

yield play('F4', 333, { vibrato });
yield play('E4', 333, { vibrato });
yield play('D4', 333);
```

- `periodMs` is the duration of a full swing. `depth` is the pitch change per step in the original speaker's units. `begins` sets the initial direction, `stepped` makes the wave jump between pitches, and `pull` draws it back toward the note between steps. A wave can carry its phase across notes.
- `glideTo('G2', 1333, { overMs: 655.2 })` reaches G2 after about 655 ms and stays there for the rest of the 1333 ms. Fractional milliseconds preserve the slope of the original glide.
- High pitches fold around the speaker's range. The falling sweep in [granny-turn.ts](granny-turn.ts) crosses the bottom three times with `wraps: -3`. Its following hold uses `on` to settle on a different pitch without a new attack.

## Playing and checking a sound

Export the sound from [index.ts](index.ts). A unit can request it with `this.sound(jump, SoundPriority.jump, 'the player jumps')`. The caller supplies the [priority](../units/sound-priority.ts) and reason. A higher priority interrupts a lower one.

[Street music](street-theme.ts) uses `entersAfterMs` to start partway through the score and `pauseMs` for the silence before it starts or resumes. [Impact noise](impact.ts) uses a `NoiseBurst` to specify the duration and pulses of a single impact.

Run `npm run build`, then `node --test tests/audio-effects.test.mjs tests/audio-cues.test.mjs tests/sound-cue-catalog.test.mjs`. These checks compare the shipped sounds with the [recordings](../../tests/audio-cues/README.md), including pitch, timing, loops and interruptions. [Sound departures](../../tests/sound-departures.test.mjs) checks the game's intentional differences from the recordings.
