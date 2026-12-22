/**
 * What a strike does to the one it hits: the reaction a hit asks of its target. A family may bring
 * impacts of its own by name; every consumer matches by identity (`case Impact.Lift`).
 */
export const Impact = {
  Knockdown: 'knockdown',
  Linked: 'linked',
  Airborne: 'airborne',
  Lift: 'lift',
  Combination: 'combination',
  Light: 'light',
  Stagger: 'stagger',
  Knockback: 'knockback',
  Forward: 'forward',
  Upper: 'upper',
  HeldStrike: 'held-strike',
  Low: 'low',
  Transform: 'transform',
  /** Dirt in the eyes: no harm done, but the victim stands rubbing them. */
  Dust: 'dust',
  /** A cat on the face: the victim staggers about blind until it lets go. Only the cat deals it. */
  Smother: 'smother',
} as const;
/**
 * An impact of the shipped cast, or one a family brings: a family adds its name by declaration merging,
 * `declare module '.../action.js' { interface FamilyImpacts { shove: true } }`, so a misspelt name does
 * not compile.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the shipped names, and open so that a family's declaration merges into it
export interface FamilyImpacts extends Record<(typeof Impact)[keyof typeof Impact], true> {}
export type Impact = Extract<keyof FamilyImpacts, string>;

const HOLDING: ReadonlySet<Impact> = new Set([
  Impact.Linked,
  Impact.Airborne,
  Impact.Lift,
  Impact.Combination,
  Impact.Knockback,
  Impact.HeldStrike,
  Impact.Transform,
]);

/** Whether the player keeps a hand on the enemy he strikes with it. No enemy keeps one on the player. */
export function takesHold(impact: Impact): boolean {
  return HOLDING.has(impact);
}
