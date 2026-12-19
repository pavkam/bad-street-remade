import type { PlayerUnit } from '../player.js';
import { settle } from './attack.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { hop, step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** The height the rising strike gains on each update, 19 in all. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- heights, one per frame
const RISING_CLIMB = [16, 2, 1];
/** How far it carries him forward in its first two updates, and in each of the rest. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;
const RISING_STEPS = hop(RISING_CLIMB).map((height, update) => ({
  frame: step(poses.Rising, { shift: height }),
  shiftBefore: update < 2 ? LAUNCH_SHIFT : CLIMB_SHIFT,
}));

/** Jumps straight up and hits low on every step, then lands. */
export function* risingStrike(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.Ready, { milliseconds: 111, stop: true }));
  yield* player.playSteps(RISING_STEPS, risingStrike.hit);
  yield* settle(player);
}

risingStrike.hit = hit(Impact.Low, { height: 54, near: 32, far: 60, contactAhead: 34 });
