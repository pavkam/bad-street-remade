/*
 * The wrap rules of positions. A position quantity (a pose anchor, an artwork width, a projected
 * position, an interaction reach) and a row (`y` and every height) wraps around the page after 256
 * units (`wrapPage`, world/projection.ts); the interaction tests add a margin so a sum never goes
 * below zero first. The original kept these in one byte, which is why the page is 256 wide, and the
 * rules keep the wrap because play reaches it: measured on the recorded tapes (an instrumented
 * build over all 144 replays), where an actor's extent or entry limit crosses a page edge, where a
 * mirrored pose is shifted, where a hit's reach is added to a ground row, and where a thrown
 * object's random height is added. No tape reaches it at a spawn on the lane edge or past animation
 * frame 127 (the poses now state the hurt box the original read there). The spaces themselves, and
 * the conversion from world to picture, are in world/projection.ts.
 */

/** Speeds and the fractional part of x are kept in 256ths of a world unit (a unit fraction). */
const FRACTIONS_PER_UNIT = 256;

/** A speed in world units per tick as stored on an entity (`motion.speed`). */
export function toFractions(units: number): number {
  return units * FRACTIONS_PER_UNIT;
}

/** World units from a stored fraction quantity (`motion.speed` or `motion.fraction`). */
export function fromFractions(fractions: number): number {
  return fractions / FRACTIONS_PER_UNIT;
}

/** A byte holds this many values; a pending step is kept in one (`wrapStep`). */
const BYTE_VALUES = 256;
/** The first stored value that stands for a negative step. */
const HIGH_BIT = BYTE_VALUES / 2;

/**
 * A pending horizontal step (`horizontalDelta`) in world units: a whole number from -128 to 127.
 * Successive nudges and anchor corrections add to it and it wraps past either end (a step of 127
 * plus 1 becomes -128), as the original's one-byte step did. Motion then moves the actor by the
 * step, except that a negative step moves one unit less far (see `pendingStepDistance`).
 */
export function wrapStep(value: number): number {
  const stored = value & (BYTE_VALUES - 1);

  return stored >= HIGH_BIT ? stored - BYTE_VALUES : stored;
}

/**
 * How far a pending step moves an actor: a negative step moves one unit less far than it says, so a
 * step of -1 moves nothing and -128 moves -127 (the original read a stored 128 to 255 as the value
 * minus 255 rather than minus 256).
 */
export function pendingStepDistance(step: number): number {
  return step < 0 ? step + 1 : step;
}
