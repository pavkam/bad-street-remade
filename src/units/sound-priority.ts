/**
 * Which sound cuts across which: an effect is heard only over the music or an effect of a lower priority.
 * The numbers mean nothing but their order.
 */
export const SoundPriority = {
  /** A punch, a strike forward, a blow that pushes back: any other effect cuts across them. */
  blow: 0,
  /** A turn or a landing. */
  footfall: 1,
  lift: 2,
  mafiosoStrike: 3,
  jump: 4,
  /** A life or a heart, and what the granny throws. */
  award: 5,
  bark: 6,
  heavyHit: 7,
  heldStrike: 8,
  /** A blast or a recovery: it cuts across the held strike. */
  blast: 9,
  /** The end of a fight. */
  finish: 10,
} as const;
