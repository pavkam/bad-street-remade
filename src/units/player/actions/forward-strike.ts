import type { PlayerUnit } from '../player.js';
import { step } from '../../shared/frames.js';
import { LUNGE_SHIFT, RECOIL_SHIFT, settle } from './attack.js';
import { forwardStrike as forwardStrikeSound } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Takes hold of the target, leans back and butts it. */
export function* forwardStrike(player: PlayerUnit): UnitSequence {
  player.broadcast(UnitSignal.ThrowRelease);
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { milliseconds: 111 }));

  if (player.strike(forwardStrike.hit)) {
    yield player.presentFrame(step(poses.StrikeExtended, { milliseconds: 222 }));
    player.nudge(-RECOIL_SHIFT);
    yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: 167 }));
    player.sound(forwardStrikeSound, SoundPriority.blow, 'the strike forward lands');
    player.nudge(RECOIL_SHIFT);
    yield player.presentFrame(step(poses.BentForward, { milliseconds: 167 }));
    player.nudge(-LUNGE_SHIFT);
    yield player.presentFrame(step(poses.StrikeRecoil, { milliseconds: 167 }));
  } else {
    player.nudge(-LUNGE_SHIFT);
  }

  yield* settle(player);
}

forwardStrike.hit = hit(Impact.Linked, { height: 62, near: 50, far: 90, contactAhead: 52 });
