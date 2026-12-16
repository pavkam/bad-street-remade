import { Facing } from '../entities/motion-rules.js';

/**
 * What every effect actor of a game shares: the thrown pieces (the basketball, the gorilla's banana)
 * share one vertical phase, and the actors that reappear after a wait share one facing and one
 * recovery. A second actor starting one of these changes what the first still reads, as in the
 * original, which held each value once. That is visible for the facing and the recovery (two
 * speech bubbles can be alive together); the vertical phase is read only by the piece that chose it,
 * as no second thrown piece can be alive (tests/effect-shared-values.test.mjs), but it is recorded
 * state of the pins, so it stays a shared value.
 */
export interface EffectShared {
  /** Which of the vertical steps the thrown pieces take each update; chosen at random as one is thrown. */
  verticalPhase: number;
  /** The facing an actor had when it last saved its action, to notice when it turns. */
  facingSnapshot: Facing;
  /** Where an actor reappears and the steps left before it does. */
  recovery: { x: number; ticksRemaining: number };
}

/** The effect actors' shared values at the start of a game. */
export function newEffectShared(): EffectShared {
  return { verticalPhase: 0, facingSnapshot: Facing.Right, recovery: { x: 0, ticksRemaining: 0 } };
}
