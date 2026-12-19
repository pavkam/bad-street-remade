import type { PlayerUnit } from '../player.js';
import { LUNGE_SHIFT, settle } from './attack.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Catches the target, leans back and turns through it with the knee. */
export function* turningStrike(player: PlayerUnit): UnitSequence {
  player.nudge(LUNGE_SHIFT);
  yield player.presentFrame(step(poses.StrikeExtended, { milliseconds: 111 }));

  if (player.strike(turningStrike.hit)) {
    yield* player.playSteps([
      { frame: step(poses.StrikeExtended, { milliseconds: 167 }) },
      { frame: step(poses.StrikeRecoil, { milliseconds: 167 }), shiftBefore: -20 },
      { frame: step(poses.KneeRaised, { milliseconds: 167 }), shiftBefore: 14 },
      { frame: step(poses.Ready, { milliseconds: 167 }), shiftBefore: 12 },
    ]);
  } else {
    player.nudge(-LUNGE_SHIFT);
  }

  yield* settle(player);
}

turningStrike.hit = hit(Impact.Airborne, { height: 62, near: 50, far: 90, contactAhead: 52 });
