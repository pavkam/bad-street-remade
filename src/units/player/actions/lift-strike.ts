import { liftStrike as liftStrikeSound } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { InteractionId } from '../../../combat/hits.js';
import type { UnitSequence } from '../../unit.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT } from './shifts.js';

const { poses } = sheet;

/** Holds the target and drives the knee into it for as long as the order stands. */
export class LiftStrike extends Attack {
  override *perform(): UnitSequence {
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended);

    if (!this.player.strike({ definition: InteractionId.Combination, contactAhead: 31 })) {
      this.player.nudge(-LUNGE_SHIFT);
      yield* this.settle();

      return;
    }

    do {
      this.player.sound(liftStrikeSound, SoundPriority.lift, 'the player lifts someone');
      yield this.show(poses.StrikeExtended, { hold: 2 });
      yield this.show(poses.KneeDrive, { hold: 2 });
    } while (this.player.commandUnchanged());

    this.letGo();
    this.player.nudge(-LUNGE_SHIFT);
    yield this.show(poses.Ready);
    yield this.player.refresh();
  }
}
