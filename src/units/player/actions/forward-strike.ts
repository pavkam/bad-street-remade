import { forwardStrike as forwardStrikeSound } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import { LUNGE_SHIFT, RECOIL_SHIFT } from './shifts.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Takes hold of the target, leans back and butts it. */
export class ForwardStrike extends Attack {
  static readonly hit = hit(Impact.Linked, { height: 62, near: 50, far: 90, contactAhead: 52 });

  override *perform(): UnitSequence {
    this.player.broadcast(UnitSignal.ThrowRelease);
    this.player.nudge(LUNGE_SHIFT);
    yield this.show(poses.StrikeExtended, { milliseconds: 111 });

    if (this.player.strike(ForwardStrike.hit)) {
      yield this.show(poses.StrikeExtended, { milliseconds: 222 });
      this.player.nudge(-RECOIL_SHIFT);
      yield this.show(poses.StrikeRecoil, { milliseconds: 167 });
      this.player.sound(forwardStrikeSound, SoundPriority.blow, 'the strike forward lands');
      this.player.nudge(RECOIL_SHIFT);
      yield this.show(poses.BentForward, { milliseconds: 167 });
      this.player.nudge(-LUNGE_SHIFT);
      yield this.show(poses.StrikeRecoil, { milliseconds: 167 });
    } else {
      this.player.nudge(-LUNGE_SHIFT);
    }

    yield* this.settle();
  }
}
