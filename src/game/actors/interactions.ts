import type { Impact } from './action.js';

/**
 * Hit definitions, named by the move that delivers them. The first fourteen are the player's hits
 * (one per impact); the rest belong to one attacker each. A family brings the names of its own.
 */
export const InteractionId = {
  /** The player's hit that delivers a Knockdown impact. */
  Knockdown: 'knockdown',
  /** The player's hit that delivers a Linked impact. */
  Linked: 'linked',
  /** The player's hit that delivers a Airborne impact. */
  Airborne: 'airborne',
  /** The player's hit that delivers a Lift impact. */
  Lift: 'lift',
  /** The player's hit that delivers a Combination impact. */
  Combination: 'combination',
  /** The player's hit that delivers a Light impact. */
  Light: 'light',
  /** The player's hit that delivers a Stagger impact. */
  Stagger: 'stagger',
  /** The player's hit that delivers a Knockback impact. */
  Knockback: 'knockback',
  /** The player's hit that delivers a Forward impact. */
  Forward: 'forward',
  /** The player's hit that delivers a Upper impact. */
  Upper: 'upper',
  /** The player's hit that delivers a HeldStrike impact. */
  HeldStrike: 'held-strike',
  /** The player's hit that delivers a Low impact. */
  Low: 'low',
  /** The player's hit that delivers a Guard impact. */
  Guard: 'guard',
  /** The player's hit that delivers a Transform impact. */
  Transform: 'transform',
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
 *   from `top` down to `bottom` that strikes any target whose hurt box it overlaps. Screen height
 *   grows downward, so a negative height is above the ground. One height is the range whose ends
 *   meet.
 * - `impact` is what the struck actor is asked to do, `damage` the health it costs the player.
 * Positions move on the rule grid (`RULE_GRID_UNITS`, two units), so a horizontal boundary between
 * two grid lines acts like the next grid line to the right (higher x). Facing right a reach from 15
 * acts as from 16 and one to 51 as to 52; facing left the distances run leftwards, so 15 acts as 14
 * and 51 as 50. Write even distances to avoid the question. Heights are rows, not on the grid.
 */
export interface HitDefinition {
  readonly impact: Impact;
  readonly height: number | HeightRange;
  readonly near: number;
  readonly far: number;
  readonly damage: number;
}

/**
 * A vertical reach: the rows from `top` (the higher end, the smaller number) down to `bottom`.
 * Rows are a byte, so a range whose ends fall either side of row 0 or 255 (an attacker standing
 * near the top or bottom of the picture) wraps with them; the geometry reads such a range as
 * covering both ends of the row space.
 */
export interface HeightRange {
  readonly top: number;
  readonly bottom: number;
}

export function hit(
  impact: Impact,
  reach: {
    readonly height: number | HeightRange;
    readonly near: number;
    readonly far: number;
  },
  damage = 0,
): HitDefinition {
  return { impact, ...reach, damage };
}

/** A hit as the geometry code reads it: signed world units; the sums they enter wrap where they are made. */
export interface InteractionDefinition {
  /** The top of the vertical reach, in rows from the attacker's ground (negative is above it). */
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

      if (top > bottom) {
        throw new RangeError(`Hit ${name}: the top of a height range lies below its bottom`);
      }

      return [
        name,
        {
          height: top,
          heightBottom: bottom,
          near: definition.near,
          far: definition.far,
          action: definition.impact,
          damage: definition.damage,
        },
      ];
    }),
  );
}
