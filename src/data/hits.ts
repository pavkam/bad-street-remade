import { Impact } from '../game/actors/action.js';
import type { InteractionDefinition } from './types.js';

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
 * The game stores each as a byte (-10 is 246); {@link INTERACTION_TABLE} converts them.
 */
export interface HitDefinition {
  readonly impact: Impact;
  readonly height: number;
  readonly near: number;
  readonly far: number;
  readonly damage: number;
}

function hit(
  impact: Impact,
  reach: { readonly height: number; readonly near: number; readonly far: number },
  damage = 0,
): HitDefinition {
  return { impact, ...reach, damage };
}

export const HITS: Readonly<Record<InteractionId, HitDefinition>> = {
  [InteractionId.Knockdown]: hit(Impact.Knockdown, { height: -28, near: 24, far: 44 }),
  [InteractionId.Linked]: hit(Impact.Linked, { height: -31, near: 25, far: 45 }),
  [InteractionId.Airborne]: hit(Impact.Airborne, { height: -31, near: 25, far: 45 }),
  [InteractionId.Lift]: hit(Impact.Lift, { height: -31, near: 25, far: 45 }),
  [InteractionId.Combination]: hit(Impact.Combination, { height: -31, near: 25, far: 45 }),
  [InteractionId.Light]: hit(Impact.Light, { height: -35, near: 15, far: 50 }),
  [InteractionId.Stagger]: hit(Impact.Stagger, { height: -28, near: 24, far: 44 }),
  [InteractionId.Knockback]: hit(Impact.Knockback, { height: -13, near: 15, far: 40 }),
  [InteractionId.Forward]: hit(Impact.Forward, { height: -28, near: 23, far: 43 }),
  [InteractionId.Upper]: hit(Impact.Upper, { height: -24, near: 23, far: 43 }),
  [InteractionId.HeldStrike]: hit(Impact.HeldStrike, { height: -31, near: 25, far: 45 }),
  [InteractionId.Low]: hit(Impact.Low, { height: -27, near: 16, far: 30 }),
  [InteractionId.Guard]: hit(Impact.Guard, { height: -15, near: 13, far: 33 }),
  [InteractionId.Transform]: hit(Impact.Transform, { height: -31, near: 25, far: 45 }),
  [InteractionId.BladeUpperCut]: hit(Impact.Combination, { height: -20, near: -10, far: 15 }, 1),
  [InteractionId.BladeLowerCut]: hit(Impact.Combination, { height: -16, near: -10, far: 15 }, 2),
  [InteractionId.MafiosoOuterStrike]: hit(
    Impact.Combination,
    { height: -43, near: 15, far: 30 },
    1,
  ),
  [InteractionId.GorillaBanana]: hit(Impact.Combination, { height: -16, near: 0, far: 12 }, 2),
  [InteractionId.ThrownObjectHit]: hit(Impact.Combination, { height: -16, near: 5, far: 20 }, 2),
  [InteractionId.KarateRoll]: hit(Impact.Lift, { height: -15, near: 5, far: 20 }, 2),
  [InteractionId.KarateDiagonalBlast]: hit(
    Impact.Combination,
    { height: -16, near: 0, far: 16 },
    2,
  ),
  [InteractionId.KarateHorizontalBlast]: hit(
    Impact.Combination,
    { height: -16, near: 0, far: 16 },
    1,
  ),
  [InteractionId.Basketball]: hit(Impact.Combination, { height: -15, near: 0, far: 16 }, 4),
  [InteractionId.BulldogBite]: hit(Impact.Combination, { height: -13, near: 7, far: 20 }, 3),
  [InteractionId.GorillaArms]: hit(Impact.Combination, { height: -15, near: 0, far: 17 }, 3),
  [InteractionId.Unreferenced]: hit(Impact.Combination, { height: -15, near: 0, far: 16 }, 2),
  [InteractionId.Pickup]: hit(Impact.Airborne, { height: -10, near: 0, far: 16 }),
  [InteractionId.FattyBelly]: hit(Impact.Linked, { height: -20, near: 12, far: 25 }),
  [InteractionId.RidingMotorcyclist]: hit(Impact.Knockdown, { height: -16, near: 30, far: 58 }),
};

const BYTE_MASK = 255;
const HIT_COUNT = Object.keys(HITS).length;

/** The hits in index order with their reach as the bytes the geometry code reads. */
export const INTERACTION_TABLE: readonly InteractionDefinition[] = Array.from(
  { length: HIT_COUNT },
  (_, id) => {
    const definition = HITS[id as InteractionId];

    return {
      height: definition.height & BYTE_MASK,
      near: definition.near & BYTE_MASK,
      far: definition.far & BYTE_MASK,
      action: definition.impact,
    };
  },
);

/** Health a hit costs the player. */
export function hitDamage(definition: number): number {
  const hitDefinition = HITS[definition as InteractionId] as HitDefinition | undefined;

  if (!hitDefinition) {
    throw new RangeError(`Missing data at index ${String(definition)}`);
  }

  return hitDefinition.damage;
}
