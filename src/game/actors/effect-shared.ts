import { Facing } from '../entities/motion-rules.js';

/**
 * What the effect actors that reappear after a wait share: one facing and one recovery. Two of them
 * can be alive together (two speech bubbles, a bubble and a motorcyclist), and the second to start
 * changes what the first still reads, as in the original, which held each value once
 * (tests/effect-shared-values.test.mjs). The thrown pieces share nothing: only one is alive at a time.
 */
export interface EffectShared {
  /** The facing an actor had when it last saved its action, to notice when it turns. */
  facingSnapshot: Facing;
  /** Where an actor reappears and the steps left before it does. */
  recovery: { x: number; ticksRemaining: number };
}

/** The effect actors' shared values at the start of a game. */
export function newEffectShared(): EffectShared {
  return { facingSnapshot: Facing.Right, recovery: { x: 0, ticksRemaining: 0 } };
}
