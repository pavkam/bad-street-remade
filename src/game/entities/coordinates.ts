import { BYTE_MASK, signedByte } from '../encoding.js';

/*
 * The coordinate spaces of the playfield.
 *
 * World units: an actor's `x` lies in a world 512 units wide that wraps; a screen pixel is two
 * units. Page units: positions relative to the visible page wrap at 256 (`sceneCoordinate`).
 * Pixels: pose anchors, artwork widths, projected positions and interaction reaches. They are
 * stored in one byte, so any sum of them wraps at 256 (`wrapPixels`); the interaction tests add a
 * margin so the original's byte arithmetic never underflows. Rows: `y` and every height count
 * scene lines downward from the top of the playfield and also live in a byte (`wrapRows`).
 *
 * The wrap is the original's own byte arithmetic, and play reaches it: a mirrored pose near a page
 * edge, a spawn at the lane edge and the doubled frame index of `interactionIndex`.
 */

/** One screen pixel is two world units. */
export const SCENE_UNITS_PER_PIXEL = 2;
/** The world wraps after this many units. */
export const WORLD_WIDTH = 512;
/** A page, and every byte-sized position, wraps after this many units. */
export const PAGE_WIDTH = 256;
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

/** World units to pixels or the other way round, before any byte wrap. */
export function toWorldUnits(pixels: number): number {
  return pixels * SCENE_UNITS_PER_PIXEL;
}

/** A pixel quantity (position, offset, extent edge) held in one byte: sums wrap at 256. */
export function wrapPixels(value: number): number {
  return value & BYTE_MASK;
}

/** A row quantity (`y`, lane baseline, height) held in one byte: sums wrap at 256. */
export function wrapRows(value: number): number {
  return value & BYTE_MASK;
}

/** A position reduced to its page, also for negative values. */
export function sceneCoordinate(value: number): number {
  return ((value % PAGE_WIDTH) + PAGE_WIDTH) % PAGE_WIDTH;
}

/** A position reduced to the world, also for negative values. */
export function worldCoordinate(value: number): number {
  return ((value % WORLD_WIDTH) + WORLD_WIDTH) % WORLD_WIDTH;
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
