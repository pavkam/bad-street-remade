# Cues no actor requests

The original's sound table has three cues that nothing in the game requests: `unused-rising-slide`
(selector 5), `unused-octave-sweep` (13) and `unused-sustained-fifth` (19). Every request in the
reconstruction names a `SoundCueId` constant, and these three have no consumer in `src/`. They
are kept because the independent recordings of the original (`tests/audio-cues/`) cover all 23
selectors, so the comparison plays them. The build compiles them into `dist/game/audio/compiled-score.js`
for Node tools and tests; the browser bundle uses `dist/game/audio/compiled-score.shipped.js`, which leaves them out.

Provenance: transcribed from the original's sound table like the other cues; the recordings in
`tests/audio-cues/original.tsv` are the evidence for each.
