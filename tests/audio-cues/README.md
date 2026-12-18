# BADSTR cue recordings

The game departs from these recordings in four approved ways ([compatibility results](../../docs/evidence/compatibility.md#approved-departures-from-the-original)). The recorders and the tests here take them back first (`withRecordedSound`, `tests/adapters/recorded/recorded-sound.mjs`), so what follows describes the original's sound; `tests/sound-departures.test.mjs` tests the game's own.

All 23 selectors start with the shipped track cursors, instrument state and music fade. In each isolated take the test selects a cue with the initialized selector cleared. These takes cover every defined cue, including effects which the game does not select.

## Reproduction

The reference gate reproduces both original instruction transcripts during `npm run verify:reference`. The two recorders use separate code and inputs. Neither reads the other's output.

- `original.tsv` and `phrasing.tsv` come from the **original x86 instructions** in the MZ load image. The Python reader checks all seven original SHA-256 digests against the Git manifest in `dos-verification-v1` (commit `30da342def0e045a49adff4ea7f76b03e1b8fe8d`). It relocates the image in memory, sets the two selector bytes, calls 64C1 twice and 8DD6 once per tick and records every speaker program or gate clear. It observes ports 43h, 42h and 61h and the selected voice at 8D6E. When recording half-steps it reads the track fields at the offsets in the archive's analysis/component-layout.json (in the evidence tag).
- `requests.tsv` records the accepted browser controller's speaker boundary at `0ba1e9dc554120588faebdf1a04397740060665b`. Each tab-delimited token is one tick, counting from 1. `voice/pitch` is one tone request, `-` one silence, `.` no call, and commas preserve same-tick call order. Equal adjacent tokens are separate requests. The original uses `voice/divisor` in the corresponding column. The interrupted take is a frozen native interaction, independently of the isolated DOS recordings.
- `catalog.json` joins the actual actor animation requests and direct assignments to track IDs, global phrase IDs, durations in sequencer steps, ordered instrument selections and all 39 original instrument definitions. An integer in a track's command list plays that global phrase. A jump or counted repeat targets a zero-based command index in the same track. Instrument selection persists across phrase boundaries. The three tracks belong to logical voices 0, 1, 2 in order. Voice 1 still sequences, but only 0 and 2 feed the PC speaker mixer. The game has only those two (its first and second voice); the notes of voice 1 are in `tests/audio-cues/inner-voices.mjs`, as the game had them until 2026-12-18, so that the catalog is still checked whole.
- `phrasing.tsv` has columns cue, absolute track, half-step, note, target pitch, modulated pitch, gate bit, remaining note count, release count, articulation. Examples include the open gate on cue 10's note zero at step 10, the closed gate on cue 3's note zero at step 6, cue 20's inner voice (which the game no longer has, so its rows are not compared) and cue 23's short release and ties.

From this checkout, point `EVIDENCE` at a clean checkout of the tag. The archive supplies Python with Unicorn 2.1.4. These commands compare the checked fixtures without rewriting them.

```sh
"$EVIDENCE/.analysis/venv/bin/python" tests/audio-cues/capture-original.py "$EVIDENCE" | diff tests/audio-cues/original.tsv -
"$EVIDENCE/.analysis/venv/bin/python" tests/audio-cues/capture-original.py "$EVIDENCE" --phrasing | diff tests/audio-cues/phrasing.tsv -
node tests/audio-cues/capture.mjs . | diff tests/audio-cues/requests.tsv -
node tests/audio-cues/overlaps.mjs . | diff tests/audio-cues/overlaps.tsv -
node --test tests/audio-cues.test.mjs
```

The last three need `npm run build`. `capture.mjs` and `overlaps.mjs` drive a build that has `src/sounds/`. The frozen browser commits that `requests.tsv` and `overlaps.tsv` were recorded on have another layout; the recorders written for it are in the history (`git show 4595821:tests/audio-cues/capture.mjs`, `git show ad7f2b25:tests/audio-cues/overlaps.mjs`).

## Timing and tuning

The browser emits one mix per 1/18 second (55.5556 ms) after two sequencer steps. Durations below are in steps of 1/36 second (27.7778 ms). The steps in a phrase include its release. Instrument changes, jumps and selecting the next phrase consume no extra step. The music's three tracks loop after 1536, 384 and 1536 steps measured from their first event. The 900-tick take includes the saved position, fade, a complete 768-tick cycle and the next pass. Cue 20 repeats its three tails every 2, 14 and 48 steps. Its 180-tick take crosses every individual loop edge. Every finite effect is recorded for 80 ticks, past its longest track, the fade and the return to music.

| Duration field | 0   | 1   | 2   | 3   | 4   | 5   | 6   | 7   | 8   | 9   | 10  | 11  | 12  | 13  | 14  | 15  |
| -------------- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Total steps    | 3   | 6   | 9   | 12  | 18  | 24  | 36  | 48  | 72  | 2   | 4   | 8   | 7   | 5   | 1   | 2   |

The last step normally clears the gate. Articulation 64 leaves it open through release and allows the next note to glide from the previous pitch. Field 14 starts with release already consumed. A zero note retains the target and octave and does not open the gate. Its modulation can continue changing the audible pitch, including when the preceding note kept the gate open.

The pitch names below describe the unshifted pitch before an instrument's octave offset, glide or vibrato. Multiply the base unit by 2 to raise one octave. The effective octave and the 16-bit pitch at exceptional offsets follow the frozen player's wrapping rules. The browser requests `pitch × (1193181.6666666667 / 19517796)` Hz. The DOS output divider at every audible recorded tick equals `floor(19517796 / pitch)`. Pitches below 768 units fail the mixer threshold. The cents column measures the offset from twelve-tone equal temperament with A4 at 440 Hz.

| Event | Name | Base units | Effective octave 4 (Hz) | Cents |
| ----- | ---- | ---------- | ----------------------- | ----- |
| 1     | C    | 268        | 262.1384                | +3.39 |
| 2     | C#   | 284        | 277.7884                | +3.78 |
| 3     | D    | 301        | 294.4166                | +4.43 |
| 4     | D#   | 318        | 311.0448                | -0.46 |
| 5     | E    | 337        | 329.6292                | +0.01 |
| 6     | F    | 358        | 350.1699                | +4.66 |
| 7     | F#   | 379        | 370.7106                | +3.35 |
| 8     | G    | 401        | 392.2294                | +1.03 |
| 9     | G#   | 425        | 415.7045                | +1.67 |
| 10    | A    | 451        | 441.1358                | +4.46 |
| 11    | A#   | 477        | 466.5672                | +1.50 |
| 12    | B    | 506        | 494.9329                | +3.68 |

## Selection and interruption

`SoundSystem.play` requires strictly greater priority. Cues 5, 13 and 19 have no request in the browser unit content or direct selector assignments. Unit calls exist for 7, 15 and 17, but their priorities are zero and cannot exceed any current selector's priority. The original catalog and the direct-selector takes retain all six. Music and the extra life award also have direct selection paths. The controller and combat actors can restore music explicitly after cues 23 and 20.

The interrupted take starts with music and submits requests after each indicated mix. Tick 20 requests jump (11). Tick 21 tries a lower-priority cue and the high-bit same selector. Tick 23 replaces jump with held strike (20). Tick 27 selects its finale (2), and tick 28's equal-priority knockdown (23) loses. Tick 32 adds the independent 80 ms impact. F1 at ticks 35 and 45 silences immediately and freezes sequencing while disabled. F2 at 100 and 125 pauses music, while the bulldog effect requested at 110 still plays. Repeated requests from the mixer retain the coarse pitch change, fine pitch change and held-trigger refresh order. The tests alter a real note's octave and duration and deliberately coalesce equal pitches to demonstrate that the independent comparison rejects each change.

## Instrument fields at the speaker boundary

The frozen `catalog.json` preserves every original instrument field. The test plays each voice twice. One pass uses the shipped notes and glide endpoints. The other uses the archived instrument rates and original target spellings recovered by [the score adapter](../adapters/recorded/score.mjs). The two must agree on pitch and release at every step. For example, the original jump aimed at G3 but stopped at pitch 2644. The game writes that endpoint as E3 minus 34 cents. The adapter recovers G3 for the original score hash. The dropped inner voices and unused cues keep their original step notation in the tests. (The gate an instrument sets when it is selected is not compared: the game has none, since in every cue a note or the start of the track follows before it could be heard.) Its sequencer wrote one synthesized voice per active track. Its PC speaker mixer consumed the pitch, the low control bit and the low volume nibble.

| Instrument settings                                                                                           | Effect in the frozen player                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `octaveOffset`, `glideEnabled`, `glideStep`                                                                   | Offset the authored octave, then move toward the target by an octave-scaled increment on each step with glide enabled.                                                                                                                                                                          |
| `vibratoEnabled`, `vibratoStep`, `vibratoPeriod`, `vibratoGated`                                              | Step pitch up and down. Gated vibrato publishes the pitch only at a half-cycle or cycle boundary.                                                                                                                                                                                               |
| `gate`, `volume`                                                                                              | Supply initial control and a refresh countdown selected by the low volume nibble. Note and release events can change the gate.                                                                                                                                                                  |
| `envelopeAttack`, `envelopeDecay`, `noise`                                                                    | Populate synth attack, decay and noise. The PC speaker mixer reads none of these three outputs. Native impact noise has its own request path.                                                                                                                                                   |
| `envelopePhase`, `instrumentParameter4`, `instrumentParameter5`                                               | Set track-local state. The accepted PC speaker path has no consumer for those values.                                                                                                                                                                                                           |
| `modulation`, `masterVolume`, `noiseControl`, `envelopeReset`, `modulationParameterA`, `modulationParameterB` | Modulation flags gate these global settings. The instrument replaces the **high** master-volume nibble only. The independent low-nibble fade delays music takeover, while the speaker reads its volume from the individual voice. The remaining global outputs do not enter the PC speaker mix. |

## Native scheduler

A track has one or two parts. Each part yields instructions from `src/audio/instruction.ts`. The original recordings call these parts voices and number them 0 and 2. Each channel (`channel.ts`) advances one part, using the 12 measured note pitches in `pitch.ts` and tracking the phase of its vibrato in `vibrato.ts`. The mixer (`mixer.ts`) remembers each channel's previous pitch, checks which channels have a change to offer and picks one for the speaker. The synthesizer (`synthesizer.ts`) converts that pitch to hertz. The browser advances two musical steps and makes one speaker request per 18 Hz tick. A held pitch, a release and a one-step note have distinct scheduling behavior.

The two title voices are where the track puts them: the street theme says `entersAfterMs: 32222` (1160 steps), played silently, which reaches the final walking-line refrain and the first fanfare-call with the observed pitch and modulation phase (each voice's vibrato starts with its first vibrating note); the original's inner voice reached its first bass-pulse there, and the game does not have it. Effects take two separate voice slots, the original's low and high ones, and their release can leave the last published tone active for the 15-step transition to music. In the original a leading hold inherits the previous effect's modulation; in the game it is a rest. The low and high slots alternate when both can sound.

Three measured properties remain audible in native units. Pitches are whole numbers of a 0.061133012491096164 Hz unit, wide sweeps fold at 65536 units (4006.413106616478 Hz), and crossing a coarse step of 256 units (15.650051197720618 Hz), settling the exact pitch and consuming a held onset are separate refreshes. Vibrato can carry its phase between targets an integral number of bands apart. Each voice remembers its last offered frequency and the frequency at its last settling adjustment. The floor of 768 units (46.95015359316186 Hz) suppresses the lowest sweeps.

`overlaps.tsv` records all 529 ordered cue pairs on the accepted build at `4595821`. Each row contains the first selector, the interrupting selector and the SHA-256 of 210 ticks of ordered tone/silence requests including tick, chosen voice and IEEE-754 frequency. The tape mixes forced selection, actor priority, explicit return to music, and F1/F2 toggles. This supplements the individual DOS divider and half-step recordings. On the same frozen build, crediting a second extra life just after tick 37 of its cue keeps the following 25 refreshes silent until an actor selects cue 2 at tick 62. The score award selects the completed effect directly during its release tail. Music returns only on the transition of the last active part to its end.

All 16 historical volume delays are positive. Each outer voice overwrites its delay before arbitration on every mix, so only its eligibility on the current tick reaches the speaker. Replacing all delays with one on the frozen player preserved every isolated request and all 529 pair recordings. Native playback carries gate and frequency eligibility directly. The Web Audio boundary receives one frequency or silence on each active tick, and a separate timed impact request. Wall-clock scheduling, oscillator and gain lifetimes, focus changes and restart belong to the page.
