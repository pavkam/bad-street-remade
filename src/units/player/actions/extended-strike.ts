import { lowHit } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../../combat/signal.js';
import { InteractionId } from '../../../combat/hits.js';
import type { UnitSequence } from '../../unit.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';

const { poses } = sheet;

/** How far he draws back before the long punch. */
const REACH_SHIFT = 10;

/** Draws back for one long punch. */
export class ExtendedStrike extends Attack {
  override *perform(): UnitSequence {
    this.player.nudge(-REACH_SHIFT);
    this.player.broadcast(UnitSignal.ThrowRelease);
    yield this.show(poses.OverheadReach, { hold: 2 });
    this.player.nudge(REACH_SHIFT);
    yield this.show(poses.AirPunch, { hold: 2 });

    if (this.player.strike({ definition: InteractionId.Forward, contactAhead: 44 })) {
      this.player.sound(lowHit, SoundPriority.heavyHit, 'the long punch lands');
      yield this.show(poses.AirPunch, { hold: 2 });
    }

    yield* this.settle();
  }
}
