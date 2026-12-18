# Slots spike: what each leftover of a slot does to play

Throwaway branch from main 930c3a68 (2026-12-18). Never merge it: `src/spike.ts` is instrumentation, and
`tests/architecture.test.mjs` fails on it by design. Work stopped here on Alex's word; nothing of it is on main.

Rulings (Alex, 2026-12-18): the slots go; a unit owns its state and the playfield keeps the list of units;
nothing a unit leaves is taken over by the next one ("we should not retain old stuff just to keep
compatibility, simplification is the key here").

## How it measures
- `CUTS=a,b` switches cuts on in the built game (`src/spike.ts`); `COUNTS_FILE` collects the notes.
- `tests/replays/spike-measure.mjs <out.json>` plays the 45 gameplay tapes and writes a hash of play, poses and
  places for every frame, and where the random requests first leave the tape.
- `spike/compare-measure.mjs <names>` compares runs with the uncut one; `spike/measure-run.sh` is the last run.
- Pictures: `tools/gates/compare-journeys.mjs <build of 930c3a68> .` with `CUTS` set (284 journeys, 239,074 presents).

## Cuts and results (tapes of 45; journey presents that differ)
- seen: own position and height at entry. 0 tapes; 0 presents.
- state: blow, hold state, action mode, doubled lines start clean. 0 tapes; 0 presents.
- speed: starts at 0. 0 tapes; journeys not run.
- links: partner and target mean the unit, and keep what it left when it goes. 0 tapes; 0 presents.
- zero: no other unit takes the player's place. 0 tapes (it never happens in them); 0 presents.
- seenpose-own: first measured by its own kind's first pose. 0 tapes (undefined instead: 44 move).
- shown-e: shows nothing until its own pose. 20 tapes change play, 17 miss their ending.
- pose-all (shown and seen = own first pose, the player too): 11 tapes change play, 10 miss their ending; 4,590 presents.
- fraction: x fraction starts at 0. 10 tapes shift position (about 15% of frames), endings hold, 1 diverges in
  random requests; 24 presents.
- gauge: the opponent gauge follows the unit, not the place. 0 tapes; 11,483 presents, and journeys change length
  (not yet explained).
- final-turn (all of the above, turn number kept): 12 tapes diverge in random requests, 10 miss their ending
  (opening-10, victory, ending-3, ending-4, ending-8, clear-4, clear-8, clear-9, death-1, death-9-deep); 15,813 presents.
- final-arrival (the same, units act newest first and the player last, no turn number): 17 diverge, 16 miss
  their ending (those ten and ending-7, clear-6, clear-10, death-6-cp1, death-10-cp2, death-8-deep).
- The synthetic pins move even where no tape does: unit-lifecycle, yield-sequences, props-play, enemy-plays,
  unit-play, entity-residue, native-programs (2 to 118 tests a cut).

## Open when the work stopped
- Decision: keep a turn number per unit, or newest first with the player last (16 tapes to re-route instead of 10).
- Tapes that diverge need new key routes, new draws and new landmarks, not `write-baseline --replace`: the suite
  checks every random request's frame and bound. Routes were recorded on the original; no tool finds one.
- Not cut yet: the lagging `onFloorRow` of the freed player place, the gauge starting on place 0, `empty()`
  keeping the records, the unit layer's draw order by slot.
- Proposed order: change play first on the slot code (clean entry, gauge), each with its own baseline commit;
  then remove the slots, which must then move no tape and no journey present.
