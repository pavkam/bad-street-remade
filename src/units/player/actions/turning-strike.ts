import { InteractionId } from '../../../combat/hits.js';
import type { ActorSequence } from '../../actor.js';
import { step } from '../../shared/frames.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT } from './shifts.js';

const { poses } = sheet;

/** Catches the target, leans back and turns through it with the knee. */
export class TurningStrike extends Attack {
  override *perform(): ActorSequence {
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended, { hold: 2 });

    if (this.player.strike({ definition: InteractionId.Airborne, contactAhead: 52 })) {
      yield* this.player.playSteps([
        { frame: step(poses.StrikeExtended, { hold: 3 }) },
        { frame: step(poses.StrikeRecoil, { hold: 3 }), shiftBefore: -20 },
        { frame: step(poses.KneeRaised, { hold: 3 }), shiftBefore: 14 },
        { frame: step(poses.Ready, { hold: 3 }), shiftBefore: 12 },
      ]);
    } else {
      this.player.nudge(-LUNGE_SHIFT);
    }

    yield* this.settle();
  }
}
