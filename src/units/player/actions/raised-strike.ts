import type { PlayerUnit } from '../player.js';
import { settle, targetIs } from './attack.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { collapseUnderWeight } from './weight.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far forward he drops the target. */
const RAISED_DROP_SHIFT = 6;

/** A straight strike that lifts the target; one too heavy to lift makes him collapse. */
export function* raisedStrike(player: PlayerUnit): UnitSequence {
  yield player.presentFrame(step(poses.StrikeExtended));

  if (player.strike(raisedStrike.hit)) {
    yield* player.playSteps([
      { frame: step(poses.StrikeExtended, { milliseconds: 111 }) },
      { frame: step(poses.StrikeRecoil, { milliseconds: 111 }), shiftBefore: 4 },
      { frame: step(poses.LiftOverhead, { milliseconds: 222 }), shiftBefore: 8 },
      { frame: step(poses.JumpRaised, { milliseconds: 111 }), shiftBefore: 2 },
    ]);

    if (targetIs(player, 'tooHeavyToLift')) {
      yield* collapseUnderWeight(player);

      return;
    }

    player.nudge(RAISED_DROP_SHIFT);
    yield player.presentFrame(step(poses.Squat));
  }

  yield* settle(player);
}

raisedStrike.hit = hit(Impact.Lift, { height: 62, near: 50, far: 90, contactAhead: 50 });
