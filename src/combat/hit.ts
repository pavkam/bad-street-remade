import { RULE_GRID_UNITS } from '../units/world.js';
import type { Impact } from '../units/impact.js';
import type { Hit } from './index.js';

/**
 * A vertical reach: the heights above the attacker's ground from `top` (the higher end, the larger
 * number) down to `bottom`. A range that falls either side of the wrap of the page (an attacker
 * standing near the top or bottom of the picture) wraps with it; the geometry reads such a range as
 * covering both ends of the page.
 */
interface HeightRange {
  readonly top: number;
  readonly bottom: number;
}

/** How a hit is written: one height or a range of them, and only what it has (see `Hit`). */
interface HitReach {
  readonly height: number | HeightRange;
  readonly near: number;
  readonly far: number;
  /** The health the blow costs the player; none if omitted. */
  readonly damage?: number;
  readonly contactAhead?: number;
}

/**
 * A hit of a move: what it does to whom it strikes, and where it strikes. The action or the unit that
 * strikes states it (`static readonly hit`, `static readonly hits`) and hands it to `strike`.
 *
 * Positions move on the rule grid (`RULE_GRID_UNITS`, two units), so a horizontal boundary between
 * two grid lines would act like the next grid line to the right: a reach that is not on the grid is
 * refused, write even distances. Heights are not on the grid.
 */
export function hit(
  impact: Impact,
  { height, near, far, damage = 0, contactAhead }: HitReach,
): Hit {
  const { top, bottom } = typeof height === 'number' ? { top: height, bottom: height } : height;

  if (top < bottom) {
    throw new RangeError('The top of the height range of a hit lies below its bottom');
  }

  for (const [edge, units] of Object.entries({ near, far })) {
    if (units % RULE_GRID_UNITS !== 0) {
      throw new RangeError(
        `The ${edge} of the reach of a hit is ${String(units)}, but positions move on a grid of ${String(RULE_GRID_UNITS)} units: write an even distance`,
      );
    }
  }

  return { impact, near, far, top, bottom, damage, contactAhead };
}
