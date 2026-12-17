import { Jump, jumpArcs } from './jump.js';

/** A running jump takes off with a speed of its own. */
const RUNNING_JUMPS = jumpArcs({ tucked: { speed: 6 }, raised: { speed: 3 } });

/** He jumps the way he runs. */
export class RunningJump extends Jump {
  protected override readonly arcs = RUNNING_JUMPS;
}
