import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { settle } from './attack.js';
import { lowHit } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far he draws back before the long punch. */
const REACH_SHIFT = 10;

/** Draws back for one long punch. */
export function* extendedStrike(player: PlayerUnit): UnitSequence {
  player.nudge(-REACH_SHIFT);
  player.broadcast(UnitSignal.ThrowRelease);
  yield player.presentFrame(step(poses.OverheadReach, { milliseconds: 111 }));
  player.nudge(REACH_SHIFT);
  yield player.presentFrame(step(poses.AirPunch, { milliseconds: 111 }));

  if (player.strike(extendedStrike.hit)) {
    player.sound(lowHit, SoundPriority.heavyHit, 'the long punch lands');
    yield player.presentFrame(step(poses.AirPunch, { milliseconds: 111 }));
  }

  yield* settle(player);
}

extendedStrike.hit = hit(Impact.Forward, { height: 56, near: 46, far: 86, contactAhead: 44 });
