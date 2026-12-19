import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { PlayerUnit } from '../player.js';
import type { UnitSequence } from '../../unit-script.js';

/** Each order starts a fresh generator on the player's existing unit. */
export type PlayerAction = (player: PlayerUnit) => UnitSequence;

export { walk } from './walk.js';
export { forwardThrow } from './forward-throw.js';
export { sweep } from './sweep.js';
export { combinationStrike } from './combination-strike.js';
export { forwardStrike } from './forward-strike.js';
export { repeatedStrike } from './repeated-strike.js';
export { liftStrike } from './lift-strike.js';
export { risingStrike } from './rising-strike.js';
export { turningStrike } from './turning-strike.js';
export { heldLinkedStrike } from './held-linked-strike.js';
export { extendedStrike } from './extended-strike.js';
export { jumpKick } from './jump-kick.js';
export { raisedStrike } from './raised-strike.js';

export { standingJump, runningJump } from './jump.js';
const { poses } = sheet;

/** He stands ready and looks at once for what to do next. */
export function* idle(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.Ready));
  yield player.refresh();
}

/** He crouches for as long as he is asked to. */
export function* crouch(player: PlayerUnit): UnitSequence {
  do {
    yield player.presentFrame(step(poses.Crouch, { stop: true }));
  } while (player.commandUnchanged());

  yield player.refresh();
}

/** He lands and takes the next order: what an order that makes no sense comes to. */
export function* land(player: PlayerUnit): UnitSequence {
  yield* player.restoreAssetAndRefresh();
}
