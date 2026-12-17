import type { Sound } from '../audio/index.js';

/**
 * How a sound stands against the others, from the weakest to the strongest. An actor's sound is heard
 * only over a weaker one (`Actor.sound`), so an equal one does not cut in. Every effect stands above the theme.
 * This is the game's rule: the sound system plays what it is given.
 */
export const Strength = {
  Theme: -1,
  /** A punch, a strike forward, a blow that pushes back: any other effect cuts across them. */
  Blow: 0,
  /** A turn or a landing. */
  Footfall: 1,
  Lift: 2,
  MafiosoStrike: 3,
  Jump: 4,
  /** The extra life, and what the granny throws. */
  Fanfare: 5,
  Bark: 6,
  HeavyHit: 7,
  HeldStrike: 8,
  /** A blast or a recovery: it cuts across the held strike. */
  Blast: 9,
  /** The end of a fight. */
  Finish: 10,
} as const;
export type Strength = number;

/** A sound of the game: what the sound system plays, and its strength. */
export interface GameSound extends Sound {
  readonly strength: Strength;
}
