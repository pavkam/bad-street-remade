// The game's sounds are ordered by their priority (src/actors/sound-priority.ts); the original numbered its cues on
// a ladder whose rungs for the ones the game plays are these, lowest first. The recorded priorities of the
// three unreachable cues (5, 6, 0) sit on that ladder, so they are placed between or with the same rungs.
const LADDER_RUNGS = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11, 12];

/** The priority a recorded ladder rung has: a rung between two priorities is a fraction above the lower. */
export function placeOfRung(rung) {
  const below = LADDER_RUNGS.filter((known) => known <= rung).length - 1;

  return below + (rung - LADDER_RUNGS[below]) * 0.25;
}
