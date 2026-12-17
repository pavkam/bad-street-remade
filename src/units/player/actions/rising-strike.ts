import { InteractionId } from '../../../combat/hits.js';
import type { ActorSequence } from '../../actor.js';
import { hop, step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';

const { poses } = sheet;

/** The height the rising strike gains on each update, 19 in all. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per frame
const RISING_CLIMB = [16, 2, 1];
/** How far it carries him forward in its first two updates, and in each of the rest. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;
const RISING_STEPS = hop(RISING_CLIMB).map((height, update) => ({
  frame: step(poses.Rising, { shift: height }),
  shiftBefore: update < 2 ? LAUNCH_SHIFT : CLIMB_SHIFT,
}));

/** Jumps straight up and hits low on every step, then lands. */
export class RisingStrike extends Attack {
  override *perform(): ActorSequence {
    yield this.show(poses.Ready, { hold: 2, stop: true });
    yield* this.player.playSteps(RISING_STEPS, { definition: InteractionId.Low, contactAhead: 34 });
    yield* this.settle();
  }
}
