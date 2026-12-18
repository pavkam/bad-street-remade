import { liftStrike as liftStrikeSound } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT } from './shifts.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Holds the target and drives the knee into it for as long as the order stands. */
export class LiftStrike extends Attack {
  static readonly hit = hit(Impact.Combination, {
    height: 62,
    near: 50,
    far: 90,
    contactAhead: 31,
  });

  override *perform(): UnitSequence {
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended);

    if (!this.player.strike(LiftStrike.hit)) {
      this.player.nudge(-LUNGE_SHIFT);
      yield* this.settle();

      return;
    }

    do {
      this.player.sound(liftStrikeSound, SoundPriority.lift, 'the player lifts someone');
      yield this.show(poses.StrikeExtended, { milliseconds: 111 });
      yield this.show(poses.KneeDrive, { milliseconds: 111 });
    } while (this.player.commandUnchanged());

    this.letGo();
    this.player.nudge(-LUNGE_SHIFT);
    yield this.show(poses.Ready);
    yield this.player.refresh();
  }
}
