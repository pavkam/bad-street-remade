import { forwardStrike as forwardStrikeSound } from '../../../sounds/forward-strike.js';
import { ActorSignal } from '../../../combat/signal.js';
import { InteractionId } from '../../../combat/hits.js';
import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT, RECOIL_SHIFT } from './shifts.js';

const { poses } = sheet;

/** Takes hold of the target, leans back and butts it. */
export class ForwardStrike extends Attack {
  override *perform(): ActorSequence {
    this.player.broadcast(ActorSignal.ThrowRelease);
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended, { hold: 2 });

    if (this.player.strike({ definition: InteractionId.Linked, contactAhead: 52 })) {
      yield this.show(poses.StrikeExtended, { hold: 4 });
      this.player.nudge(-RECOIL_SHIFT);
      yield this.show(poses.StrikeRecoil, { hold: 3 });
      this.player.sound(forwardStrikeSound);
      this.player.nudge(RECOIL_SHIFT);
      yield this.show(poses.BentForward, { hold: 3 });
      this.player.nudge(-LUNGE_SHIFT);
      yield this.show(poses.StrikeRecoil, { hold: 3 });
    } else {
      this.player.nudge(-LUNGE_SHIFT);
    }

    yield* this.settle();
  }
}
