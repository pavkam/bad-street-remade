# Cues no actor requests

The original's sound table has three cues that nothing in the game requests: `unused-rising-slide`
(selector 5), `unused-octave-sweep` (13) and `unused-sustained-fifth` (19). They are kept because the
independent recordings of the original (`tests/audio-cues/`) cover all 23 selectors, so the comparison plays
them. They are written like the game's sounds (`src/sounds/`) but live here, so the game does not have them;
`soundsOf` (`tests/adapters/audio-cue.mjs`) puts them beside the shipped ones by their selector.

Their `strength` is the priority the original recorded for them (rungs 5, 6 and 0 of its ladder) placed between
the game's own (`placeOfRung` in `tests/adapters/recorded/ladder-rungs.mjs`).

Provenance: transcribed from the original's sound table like the other cues; the recordings in
`tests/audio-cues/original.tsv` are the evidence for each.
