# Editing the BADSTR score

The noise of an impact (the screen shake) is the one sound that is not a score: it is `GameParameters.audio.impact`, made by `src/game/audio/web-audio-speaker.ts`.

Each `.score` file owns one game cue and is named after it: `extra-life.score` is `SoundCueId.ExtraLife` in `src/game/audio/sound-cues.ts`, and its first line is `cue extra-life`. The selector actors and the session request it by comes from that name, so a file needs no number. Cues no actor requests are test evidence and live in [`tests/audio-cues/unreachable-cues/`](../../tests/audio-cues/unreachable-cues/README.md); they stay out of the browser bundle. Give phrases and tracks local names. Instruments are shared across cues and declared in `instruments.patches`. The build compiles these files into the same JavaScript data module for the browser bundle and Node.

The tempo is 36 steps a second: the sequencer takes one step every 27.78 ms and the speaker is refreshed after every second step (18 times a second). In the street theme, `C2/8 E2/8 G2/8` plays three notes, each eight sequencer steps long. The pitch is written before instrument transposition. Twelve steps take one third of a second on the accepted game clock. The mixer hears the result after every second step.

| Notation                       | Playback                                                                                                                                                         |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@street-arpeggio`             | Select a named instrument. It stays selected on this track across phrases.                                                                                       |
| `A4/7`                         | Play A in octave 4 for seven steps including the final release. With zero transpose its nominal frequency is 441.1358 Hz.                                        |
| `A4/7~`                        | Keep the gate open through the final step so the next event can continue the pitch modulation.                                                                   |
| `A4/1`                         | Play the one-step event with no separate release step.                                                                                                           |
| `sustain/4`                    | Spend four steps at the previous target pitch (it is no rest: an open gate keeps sounding and modulating; a closed gate stays closed until a new pitched event). |
| `sustain@5/2`                  | Same sustain. The optional octave preserves the source spelling in two phrase-opening sustains and has no pitch effect.                                          |
| `:refrain`, `repeat 2 refrain` | Name a position in this track, then play the marked section twice more.                                                                                          |
| `:cycle`, `loop cycle`         | Jump back to the label indefinitely. A loop must include a timed event.                                                                                          |
| `stop`                         | End this track. The other tracks continue.                                                                                                                       |
| `enter after 1160`             | Under `cue`, before the phrases: the game first hears this cue 1160 steps in (the title's entrance into the street theme), with every voice as it would be then. |

A length is any whole number of steps. Spell pitches C through B with optional sharps and octaves 0–7. Put each phrase declaration above the tracks which use it. Consecutive phrase names on a track play in order. A cue may write one, two or three tracks, and the voices it leaves out are silent. **The speaker plays only the first and the third track**, taking turns when both have something new; the second is kept in time but never heard, and a cue with notes only there is refused by the build. A sound that begins with a `sustain` carries on at the pitch and vibrato the sound before it left, as in the original, so it does not sound the same after every sound. The title does not start the theme at its beginning: `enter after 1160` in `street-theme.score` plays that many steps silently first, so the arpeggio is in its seventh `walking-line`, the pulse in its first `bass-pulse` and the melody at its first `fanfare-call`.

Declare each instrument with `patch name`. Phrases select it with `@name`. Omitted settings give a closed gate, zero transposition and no glide or vibrato. A semicolon begins a comment.

```text
patch street-fanfare
  gate=closed glide=4units vibrato=30units/4steps
```

- `gate=open` opens the gate when the patch is selected, including before a sustain. A pitched event opens either gate.
- `transpose=-1` lowers a note by one octave.
- `glide=4units` moves the pitch toward the target by this increment each step at octave zero. A unit is the smallest pitch change the speaker's timer can make, 0.061133012491096164 Hz at octave zero; every shipped patch is a whole number of units, and `0.5Hz` is also accepted. Each higher octave doubles the increment.
- `vibrato=30units/4steps` moves the pitch by that many units each step and reverses every four steps. Add `/stepped` to publish only at the midpoint and end of each half-cycle.

Run `npm run build` followed by `node --test tests/score-codec.test.mjs tests/audio-cues.test.mjs`. Malformed score input reports the file and line. The independent fixtures cover pitch, timing, individual speaker calls, all loop edges and mute/resume. [Original and frozen recordings](../../tests/audio-cues/README.md)
