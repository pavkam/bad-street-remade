import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { collapseUnderWeight } from './weight.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far forward he drops the target. */
const RAISED_DROP_SHIFT = 6;

/** A straight strike that lifts the target; one too heavy to lift makes him collapse. */
export class RaisedStrike extends Attack {
  static readonly hit = hit(Impact.Lift, { height: 62, near: 50, far: 90, contactAhead: 50 });

  override *perform(): UnitSequence {
    yield this.show(poses.StrikeExtended);

    if (this.player.strike(RaisedStrike.hit)) {
      yield* this.player.playSteps([
        { frame: step(poses.StrikeExtended, { milliseconds: 111 }) },
        { frame: step(poses.StrikeRecoil, { milliseconds: 111 }), shiftBefore: 4 },
        { frame: step(poses.LiftOverhead, { milliseconds: 222 }), shiftBefore: 8 },
        { frame: step(poses.JumpRaised, { milliseconds: 111 }), shiftBefore: 2 },
      ]);

      if (this.targetIs('tooHeavyToLift')) {
        yield* collapseUnderWeight(this.player);

        return;
      }

      this.player.nudge(RAISED_DROP_SHIFT);
      yield this.show(poses.Squat);
    }

    yield* this.settle();
  }
}
