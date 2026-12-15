import { BYTE_MASK, signedByte } from '../encoding.js';

/*
 * The byte arithmetic of positions. Pixel quantities (pose anchors, artwork widths, projected
 * positions and interaction reaches) are stored in one byte, so any sum of them wraps at 256
 * (`wrapPixels`); the interaction tests add a margin so the original's byte arithmetic never
 * underflows. Rows (`y` and every height) also live in a byte (`wrapRows`). The wrap is the
 * original's own. Measured on the recorded tapes (an instrumented build over all 144 replays), play
 * reaches it where an actor's extent or entry limit crosses a page edge, where a mirrored pose is
 * shifted, where a hit's reach is added to a ground row, and where a thrown object's random height
 * is added; no tape reaches it at a spawn on the lane edge or past animation frame 127 (the poses
 * now state the hurt box the original read there). The spaces themselves, and the conversion
 * from world to picture, are in world/projection.ts.
 */

/** Speeds and the fractional part of x are kept in 256ths of a world unit. */
export const SUBPIXELS_PER_UNIT = 256;

/** A speed in world units per tick as stored on an entity (`motionRate`). */
export function toSubpixels(units: number): number {
  return units * SUBPIXELS_PER_UNIT;
}

/** World units from a stored subpixel quantity (`motionRate` or `xFraction`). */
export function fromSubpixels(subpixels: number): number {
  return subpixels / SUBPIXELS_PER_UNIT;
}

/** A pixel quantity (position, offset, extent edge) held in one byte: sums wrap at 256. */
export function wrapPixels(value: number): number {
  return value & BYTE_MASK;
}

/** A row quantity (`y`, lane baseline, height) held in one byte: sums wrap at 256. */
export function wrapRows(value: number): number {
  return value & BYTE_MASK;
}

/**
 * A pending horizontal step (`horizontalDelta`) in world units, held as a signed byte, -128 to 127.
 * The original adds to one byte, so successive nudges and anchor corrections wrap at 256: a
 * step of 127 plus 1 becomes -128. Motion then moves the actor by the step, except that a negative
 * step moves one unit less far (see `pendingStepDistance`).
 */
export function wrapStep(value: number): number {
  return signedByte(value & BYTE_MASK);
}

/**
 * How far a pending step moves an actor. The original reads a step byte of 128 or more as the byte
 * minus 255 rather than minus 256, so a signed step of -1 (byte 255) moves nothing and -128 (byte
 * 128) moves -127.
 */
export function pendingStepDistance(step: number): number {
  return step < 0 ? step + 1 : step;
}
