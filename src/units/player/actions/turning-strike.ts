import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT } from './shifts.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Catches the target, leans back and turns through it with the knee. */
export class TurningStrike extends Attack {
  static readonly hit = hit(Impact.Airborne, { height: 62, near: 50, far: 90, contactAhead: 52 });

  override *perform(): UnitSequence {
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended, { milliseconds: 111 });

    if (this.player.strike(TurningStrike.hit)) {
      yield* this.player.playSteps([
        { frame: step(poses.StrikeExtended, { milliseconds: 167 }) },
        { frame: step(poses.StrikeRecoil, { milliseconds: 167 }), shiftBefore: -20 },
        { frame: step(poses.KneeRaised, { milliseconds: 167 }), shiftBefore: 14 },
        { frame: step(poses.Ready, { milliseconds: 167 }), shiftBefore: 12 },
      ]);
    } else {
      this.player.nudge(-LUNGE_SHIFT);
    }

    yield* this.settle();
  }
}
