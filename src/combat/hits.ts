import { Impact } from './impact.js';

/**
 * Hit definitions, named by the move that delivers them. The first thirteen are the player's hits
 * (one per impact); the rest belong to one attacker each. A family brings the names of its own.
 */
export const InteractionId = {
  /** The player's hits: each is named for the impact it delivers (`Impact`), in the same order. */
  ...Impact,
  /** The mafioso blade's horizontal (upper) cut. */
  BladeUpperCut: 'blade-upper-cut',
  /** The mafioso blade's diagonal (lower) cut. */
  BladeLowerCut: 'blade-lower-cut',
  /** Hit by the mafioso's first and fourth strikes; no other attacker uses it. */
  OuterStrike: 'outer-strike',
  /** Hit by the thrown banana (the gorilla's attack effect, spinBanana). */
  Banana: 'banana',
  /** Hit by a thrown object in flight (travelingImpact: the granny's purse, a heart or a bomb). */
  ThrownObjectHit: 'thrown-object-hit',
  /** Bumped by the karate fighter's rolling walk (walk). */
  Roll: 'roll',
  /** Struck by the karate fighter's first (diagonal) hand-blast. */
  DiagonalBlast: 'diagonal-blast',
  /** Struck by the karate fighter's second (horizontal) hand-blast. */
  HorizontalBlast: 'horizontal-blast',
  /** Hit by the thrown basketball (throwBasketball). */
  Basketball: 'basketball',
  /** Bitten by the leaping bulldog (linkedAttack). */
  Bite: 'bite',
  /** Hit by the gorilla's swinging arms (swingArms). */
  Arms: 'arms',
  /** Collected by the player (the bonus heart, collectableApproach). */
  Pickup: 'pickup',
  /** Struck by the fatty's belly bump (strike). */
  Belly: 'belly',
  /** Struck by the motorcyclist as he rides through (fallingRecovery); the hit is anchored at 40. */
  RidingMotorcyclist: 'riding-motorcyclist',
} as const;
export type InteractionId = string;

/**
 * What a hit reaches and does. Measured from the attacker in world units, the unit of the target's
 * hurt box once its sheet is read:
 * - `near` and `far` are the horizontal reach, along the way the attacker faces, from the anchor
 *   of its current drawing. Positive is ahead; a negative `near` starts behind the anchor.
 * - `height` is the vertical reach from the attacker's ground position: one height, or a range
 *   from `top` down to `bottom` that strikes any target whose hurt box it overlaps. A height is
 *   measured up from the ground, as a hurt box's `floor` and `ceiling` are. One height is the
 *   range whose ends meet.
 * - `impact` is what the struck actor is asked to do, `damage` the health it costs the player.
 * Positions move on the rule grid (`RULE_GRID_UNITS`, two units), so a horizontal boundary between
 * two grid lines acts like the next grid line to the right (higher x). Facing right a reach from 15
 * acts as from 16 and one to 51 as to 52; facing left the distances run leftwards, so 15 acts as 14
 * and 51 as 50. A family's reach that is not on the grid is refused when the game is built (`checkFamilies`):
 * write even distances. Heights are not on the grid.
 */
export interface HitDefinition {
  readonly impact: Impact;
  readonly height: number | HeightRange;
  readonly near: number;
  readonly far: number;
  /** The health the blow costs the player; none if omitted. */
  readonly damage?: number;
}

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

export function hit(
  impact: Impact,
  reach: {
    readonly height: number | HeightRange;
    readonly near: number;
    readonly far: number;
    /** The health the blow costs its target; none if omitted. */
    readonly damage?: number;
  },
): HitDefinition {
  return { impact, ...reach };
}

/** A hit as the geometry code reads it: signed world units; the sums they enter wrap where they are made. */
export interface InteractionDefinition {
  /** The top of the vertical reach as rows from the attacker's ground: negative is up the page, so a hit written as a height above the ground enters here negated. */
  readonly height: number;
  /** The bottom of the vertical reach; the same as `height` for a strike at one height. */
  readonly heightBottom: number;
  readonly near: number;
  readonly far: number;
  readonly action: Impact;
  /** Health the hit costs the player. */
  readonly damage: number;
}

/** The hits with their reach and heights as signed world units, by name. */
export function interactionTable(
  hits: Readonly<Record<InteractionId, HitDefinition>>,
): Readonly<Record<InteractionId, InteractionDefinition>> {
  return Object.fromEntries(
    Object.entries(hits).map(([name, definition]) => {
      const { top, bottom } =
        typeof definition.height === 'number'
          ? { top: definition.height, bottom: definition.height }
          : definition.height;

      if (top < bottom) {
        throw new RangeError(`Hit ${name}: the top of a height range lies below its bottom`);
      }

      return [
        name,
        {
          // A height above the ground is a smaller row: the geometry measures rows down the page.
          height: 0 - top,
          heightBottom: 0 - bottom,
          near: definition.near,
          far: definition.far,
          action: definition.impact,
          damage: definition.damage ?? 0,
        },
      ];
    }),
  );
}
