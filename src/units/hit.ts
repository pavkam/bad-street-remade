import { validateInteger, validateObject } from '../utils.js';
import type { Seen } from './state.js';
import type { UnitDirection } from './facing.js';
import type { Impact } from './impact.js';
import { RULE_GRID_UNITS } from '../geometry.js';

/** A weapon can strike from its own edge while its owner keeps the same hurt box. */
export type StrikeOrigin = Pick<Seen, 'projectedX' | 'facing' | 'groundRow'> & {
  /** Exact contact position before the rule grid rounds it for reach. */
  readonly x: number;
  readonly anchor: number;
};

/**
 * One hit of a move (made with `hit`). Measured from the attacker in world units, the unit of
 * the target's hurt box once its sheet is read.
 */
export interface Hit {
  /** Ordinary attacks select the first target. An area hit reaches every eligible unit. */
  readonly targets?: 'first' | 'all';
  /** What the struck unit is asked to react to. */
  readonly impact: Impact;
  /**
   * The horizontal reach, along the way the attacker faces, from the anchor of its current drawing.
   * Positive is ahead; a negative `near` starts behind the anchor.
   */
  readonly near: number;
  readonly far: number;
  /**
   * The vertical reach from `top` down to `bottom`, as heights above the attacker's ground, as a hurt
   * box's `floor` and `ceiling` are: it strikes any target whose hurt box it overlaps. The two are the
   * same for a strike at one height.
   */
  readonly top: number;
  readonly bottom: number;
  /** The health cost used by reactions that take damage. */
  readonly damage: number;
  /**
   * How far ahead of the striker the victim is held while the hit lasts: where the fist or the foot
   * meets it (world units, along the way the striker faces). None: the victim is not moved to it.
   */
  readonly contactAhead: number | undefined;
  /**
   * The striker has to get at the victim's head: his hands round its neck, his palms on its ears, dirt
   * in its eyes. One whose head is out of his reach is not struck by it at all.
   */
  readonly atHead?: true;
}

/** The blow that last struck a unit and where its attacker stood. A record starts with no hit. */
export interface Blow {
  /** The hit that struck the unit; undefined until one has. */
  by: Hit | undefined;
  /**
   * How far from the attacker's anchor the struck unit lines its own up (world units); undefined
   * when the hit asks for no alignment. A new record shifts by 0.
   */
  anchorShift: number | undefined;
  /**
   * The attacker's place on its page when it struck, kept level with the street as it scrolls. Like
   * the pending step (`horizontalDelta`) it wraps as a signed step: a blow struck from the
   * second page lines its victim up by the place on the page, and an anchor correction past 127
   * world units in either direction becomes a step the other way (a short walk, not a long one).
   */
  strikerAnchorX: number;
  /** The heading of the attacker that struck the unit (or, for the player, the side the opponent is on). */
  direction: UnitDirection;
}

/** How a hit is written: one height or a range of them, and only what it has (see `Hit`). */
interface HitReach {
  readonly targets?: Hit['targets'];
  /** One height or a range measured up from the ground. A range can wrap across row zero. */
  readonly height: number | Pick<Hit, 'top' | 'bottom'>;
  readonly near: number;
  readonly far: number;
  /** The health cost defaults to zero. */
  readonly damage?: number;
  readonly contactAhead?: number;
  readonly atHead?: true;
}

/**
 * Define an attack in a unit's `hits` or alongside the move that delivers it with `strike`.
 *
 * Positions move on the rule grid (`RULE_GRID_UNITS`, two units), so a horizontal boundary between
 * two grid lines would act like the next grid line to the right: a reach that is not on the grid is
 * refused, write even distances. Heights are not on the grid.
 */
export function hit(impact: Impact, reach: HitReach): Hit {
  if (typeof impact !== 'string' || impact.trim().length === 0) {
    throw new TypeError('impact must be a nonempty string');
  }

  validateObject(reach, 'reach');

  const { height, near, far, damage = 0, contactAhead, targets, atHead } = reach;

  if (targets !== undefined && !['first', 'all'].includes(targets)) {
    throw new RangeError("targets must be 'first' or 'all'");
  }

  if (typeof height !== 'number') {
    validateObject(height, 'height');
  }

  const { top, bottom } = typeof height === 'number' ? { top: height, bottom: height } : height;

  validateInteger(top, 'top', Number.MIN_SAFE_INTEGER);
  validateInteger(bottom, 'bottom', Number.MIN_SAFE_INTEGER);
  validateInteger(damage, 'damage');

  if (contactAhead !== undefined) {
    validateInteger(contactAhead, 'contactAhead', Number.MIN_SAFE_INTEGER);
  }

  if (top < bottom) {
    throw new RangeError('The top of the height range of a hit lies below its bottom');
  }

  for (const [edge, units] of Object.entries({ near, far })) {
    validateInteger(units, edge, Number.MIN_SAFE_INTEGER);

    if (units % RULE_GRID_UNITS !== 0) {
      throw new RangeError(
        `The ${edge} of the reach of a hit is ${String(units)}, but positions move on a grid of ${String(RULE_GRID_UNITS)} units: write an even distance`,
      );
    }
  }

  return {
    impact,
    near,
    far,
    top,
    bottom,
    damage,
    contactAhead,
    ...(targets !== undefined && { targets }),
    ...(atHead === true && { atHead }),
  };
}
