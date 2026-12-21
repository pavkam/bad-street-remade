# Historical names and audio formats

The small rule tables and [audio evidence](../../audio-cues/README.md) predate several renames. These adapters translate at the test boundary.

- [kinds.mjs](kinds.mjs) names the shipped unit kinds used in tests. [names.mjs](names.mjs) and [sprites.mjs](sprites.mjs) map names for fixture tables, the sound catalog and stand-in artwork.
- [cue-numbers.mjs](cue-numbers.mjs) and [legacy-names.mjs](legacy-names.mjs) identify the original cues.
- [score.mjs](score.mjs) interprets the old pitch and score data. [speaker.mjs](speaker.mjs) plays one sound at a time, as the PC speaker did, and [recorded-sound.mjs](recorded-sound.mjs) adds the rest of its historical behavior for the [sound comparisons](../../audio-cues.test.mjs).

Use the current unit and move names in [new gameplay tests](../../../docs/verifying-gameplay.md).
