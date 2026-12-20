# Historical names and audio formats

The small rule tables and [audio evidence](../../audio-cues/README.md) predate several renames. These adapters translate at the test boundary.

- [kinds.mjs](kinds.mjs) names the shipped unit kinds used in tests. [names.mjs](names.mjs) and [sprites.mjs](sprites.mjs) map names for fixture tables, the sound catalog and stand-in artwork.
- [cue-numbers.mjs](cue-numbers.mjs), [cue-priorities.mjs](cue-priorities.mjs) and [legacy-names.mjs](legacy-names.mjs) identify the original cues and priorities.
- [score.mjs](score.mjs) and [ladder-rungs.mjs](ladder-rungs.mjs) interpret the old pitch and score data. [recorded-sound.mjs](recorded-sound.mjs) isolates the historical speaker behavior for [sound comparisons](../../sound-departures.test.mjs).

Use the current unit and move names in [new gameplay tests](../../../docs/verifying-gameplay.md).
