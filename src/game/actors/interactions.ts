import { toPixels } from '../world/projection.js';
import { Impact } from './action.js';

/**
 * Hit definitions, named by the move that delivers them. The number is the hit's index in the
 * original table: it is also what a struck actor remembers as the hit that struck it. Entries 0 to
 * 13 are the player's hits (one per impact); the rest belong to one attacker each.
 */
export const InteractionId = {
  /** The player's hit that delivers a Knockdown impact. */
  Knockdown: 0,
  /** The player's hit that delivers a Linked impact. */
  Linked: 1,
  /** The player's hit that delivers a Airborne impact. */
  Airborne: 2,
  /** The player's hit that delivers a Lift impact. */
  Lift: 3,
  /** The player's hit that delivers a Combination impact. */
  Combination: 4,
  /** The player's hit that delivers a Light impact. */
  Light: 5,
  /** The player's hit that delivers a Stagger impact. */
  Stagger: 6,
  /** The player's hit that delivers a Knockback impact. */
  Knockback: 7,
  /** The player's hit that delivers a Forward impact. */
  Forward: 8,
  /** The player's hit that delivers a Upper impact. */
  Upper: 9,
  /** The player's hit that delivers a HeldStrike impact. */
  HeldStrike: 10,
  /** The player's hit that delivers a Low impact. */
  Low: 11,
  /** The player's hit that delivers a Guard impact. */
  Guard: 12,
  /** The player's hit that delivers a Transform impact. */
  Transform: 13,
  /** The mafioso blade's horizontal (upper) cut. */
  BladeUpperCut: 14,
  /** The mafioso blade's diagonal (lower) cut. */
  BladeLowerCut: 15,
  /** Hit by the mafioso's first and fourth strikes; no other attacker uses it. */
  OuterStrike: 16,
  /** Hit by the thrown banana (the gorilla's attack effect, spinBanana). */
  Banana: 17,
  /** Hit by a thrown object in flight (travelingImpact: the granny's purse, a heart or a bomb). */
  ThrownObjectHit: 18,
  /** Bumped by the karate fighter's rolling walk (walk). */
  Roll: 19,
  /** Struck by the karate fighter's first (diagonal) hand-blast. */
  DiagonalBlast: 20,
  /** Struck by the karate fighter's second (horizontal) hand-blast. */
  HorizontalBlast: 21,
  /** Hit by the thrown basketball (throwBasketball). */
  Basketball: 22,
  /** Bitten by the leaping bulldog (linkedAttack). */
  Bite: 23,
  /** Hit by the gorilla's swinging arms (swingArms). */
  Arms: 24,
  /** No move requests this hit; the original table has it, so it is kept. */
  Unreferenced: 25,
  /** Collected by the player (the bonus heart, collectableApproach). */
  Pickup: 26,
  /** Struck by the fatty's belly bump (strike). */
  Belly: 27,
  /** Struck by the motorcyclist as he rides through (fallingRecovery); the hit is anchored at 40. */
  RidingMotorcyclist: 28,
} as const;
export type InteractionId = (typeof InteractionId)[keyof typeof InteractionId];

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
 * The game places a strike on whole art pixels, so every distance and height is a multiple of
 * two units; {@link interactionTable} rejects the rest and stores the others as bytes (-10 is 246).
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

/**
 * The hit no move requests: kept for the recorded fixtures only (the geometry pin in
 * tests/pins/geometry draws hit indices over all 29 entries, so a hole would break it).
 */
export const UNREFERENCED_HIT = hit(Impact.Combination, { height: -30, near: 0, far: 32 }, 2);

/** A hit as the geometry code reads it: reach and height as bytes (a negative one wraps). */
export interface InteractionDefinition {
  /** The top of the vertical reach, in art pixels from the attacker's ground. */
  readonly height: number;
  /** The bottom of the vertical reach; the same as `height` for a strike at one height. */
  readonly heightBottom: number;
  readonly near: number;
  readonly far: number;
  readonly action: Impact;
  /** Health the hit costs the player. */
  readonly damage: number;
}

const BYTE_MASK = 255;

/** A strike distance in art pixels; a distance between two pixels is an error, not a rounding. */
function artPixels(units: number, id: number): number {
  const pixels = toPixels(units);

  if (!Number.isInteger(pixels)) {
    throw new RangeError(
      `Hit ${String(id)}: ${String(units)} is not a multiple of two world units (one art pixel)`,
    );
  }

  return pixels;
}

/** The hits in index order with their reach as the bytes the geometry code reads. */
export function interactionTable(
  hits: Readonly<Record<number, HitDefinition>>,
): readonly InteractionDefinition[] {
  return Array.from({ length: Object.keys(hits).length }, (_, id) => {
    const definition = hits[id];

    if (definition === undefined) {
      throw new RangeError(`Missing hit ${String(id)}`);
    }

    const { top, bottom } =
      typeof definition.height === 'number'
        ? { top: definition.height, bottom: definition.height }
        : definition.height;

    if (top > bottom) {
      throw new RangeError(`Hit ${String(id)}: the top of a height range lies below its bottom`);
    }

    return {
      height: artPixels(top, id) & BYTE_MASK,
      heightBottom: artPixels(bottom, id) & BYTE_MASK,
      near: artPixels(definition.near, id) & BYTE_MASK,
      far: artPixels(definition.far, id) & BYTE_MASK,
      action: definition.impact,
      damage: definition.damage,
    };
  });
}
