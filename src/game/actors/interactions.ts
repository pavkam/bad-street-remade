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
  MafiosoOuterStrike: 16,
  /** Hit by the thrown banana (the gorilla's attack effect, spinBanana). */
  GorillaBanana: 17,
  /** Hit by a thrown object in flight (travelingImpact: the granny's purse, a heart or a bomb). */
  ThrownObjectHit: 18,
  /** Bumped by the karate fighter's rolling walk (karateGuyWalk). */
  KarateRoll: 19,
  /** Struck by the karate fighter's first (diagonal) hand-blast. */
  KarateDiagonalBlast: 20,
  /** Struck by the karate fighter's second (horizontal) hand-blast. */
  KarateHorizontalBlast: 21,
  /** Hit by the thrown basketball (throwBasketball). */
  Basketball: 22,
  /** Bitten by the leaping bulldog (bulldogLinkedAttack). */
  BulldogBite: 23,
  /** Hit by the gorilla's swinging arms (swingGorillaArms). */
  GorillaArms: 24,
  /** No move requests this hit; the original table has it, so it is kept. */
  Unreferenced: 25,
  /** Collected by the player (the bonus heart, collectableApproach). */
  Pickup: 26,
  /** Struck by the fatty's belly bump (fattyStrike). */
  FattyBelly: 27,
  /** Struck by the motorcyclist as he rides through (fallingRecovery); the hit is anchored at 40. */
  RidingMotorcyclist: 28,
} as const;
export type InteractionId = (typeof InteractionId)[keyof typeof InteractionId];

/**
 * What a hit reaches and does. Measured from the attacker in game units:
 * - `near` and `far` are the horizontal reach, along the way the attacker faces, from the anchor
 *   of its current drawing. Positive is ahead; a negative `near` starts behind the anchor.
 * - `height` is the vertical reach from the attacker's ground position. Screen height grows
 *   downward, so a negative height is above the ground.
 * - `impact` is what the struck actor is asked to do, `damage` the health it costs the player.
 * The game stores each as a byte (-10 is 246); {@link interactionTable} converts them.
 */
export interface HitDefinition {
  readonly impact: Impact;
  readonly height: number;
  readonly near: number;
  readonly far: number;
  readonly damage: number;
}

export function hit(
  impact: Impact,
  reach: { readonly height: number; readonly near: number; readonly far: number },
  damage = 0,
): HitDefinition {
  return { impact, ...reach, damage };
}

/**
 * The hit no move requests. Kept because the original table has it and the geometry pin
 * (tests/pins/geometry) draws hit indices over all 29 entries, so a hole would break it.
 */
export const UNREFERENCED_HIT = hit(Impact.Combination, { height: -15, near: 0, far: 16 }, 2);

/** A hit as the geometry code reads it: reach and height as bytes (a negative one wraps). */
export interface InteractionDefinition {
  readonly height: number;
  readonly near: number;
  readonly far: number;
  readonly action: Impact;
  /** Health the hit costs the player. */
  readonly damage: number;
}

const BYTE_MASK = 255;

/** The hits in index order with their reach as the bytes the geometry code reads. */
export function interactionTable(
  hits: Readonly<Record<InteractionId, HitDefinition>>,
): readonly InteractionDefinition[] {
  return Array.from({ length: Object.keys(hits).length }, (_, id) => {
    const definition = hits[id as InteractionId];

    return {
      height: definition.height & BYTE_MASK,
      near: definition.near & BYTE_MASK,
      far: definition.far & BYTE_MASK,
      action: definition.impact,
      damage: definition.damage,
    };
  });
}
