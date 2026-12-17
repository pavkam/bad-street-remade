import { lowHit } from '../../../sounds/low-hit.js';
import { ActorSignal } from '../../../combat/signal.js';
import { InteractionId } from '../../../combat/hits.js';
import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';

const { poses } = sheet;

/** How far he draws back before the long punch. */
const REACH_SHIFT = 10;

/** Draws back for one long punch. */
export class ExtendedStrike extends Attack {
  override *perform(): ActorSequence {
    this.player.nudge(-REACH_SHIFT);
    this.player.broadcast(ActorSignal.ThrowRelease);
    yield this.show(poses.OverheadReach, { hold: 2 });
    this.player.nudge(REACH_SHIFT);
    yield this.show(poses.AirPunch, { hold: 2 });

    if (this.player.strike({ definition: InteractionId.Forward, contactAhead: 44 })) {
      this.player.sound(lowHit);
      yield this.show(poses.AirPunch, { hold: 2 });
    }

    yield* this.settle();
  }
}
