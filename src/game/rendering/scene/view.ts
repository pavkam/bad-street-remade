import type { Pose } from '../../actors/sheets.js';

/** Row addresses snap to even rows by clearing the lowest bit of the byte. */
export const EVEN_ROW_MASK = 254;

/** The slot where launched things go; it is drawn last and so on top. */
const LAUNCHED_SLOT = 4;

/** Entity slots in the order their sprites are drawn: the others from the highest down, then the launched. */
export const SPRITE_DRAW_ORDER: readonly number[] = [
  ...Array.from({ length: LAUNCHED_SLOT }, (_, below) => LAUNCHED_SLOT - 1 - below),
  LAUNCHED_SLOT,
];

/**
 * The player's origin correction, which is taken from its pose when its drawn pose changes and kept
 * until the next change (it is not a function of the current pose).
 */
export interface PlayerOrigin {
  /** The drawn pose the correction was taken at; none while nothing is drawn. */
  pose: Pose | undefined;
  correction: number;
}
