import { forwardStrike as forwardStrikeSound } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../../combat/index.js';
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
    yield this.show(poses.StrikeExtended, { hold: 2 });

    if (this.player.strike(ForwardStrike.hit)) {
      yield this.show(poses.StrikeExtended, { hold: 4 });
      this.player.nudge(-RECOIL_SHIFT);
      yield this.show(poses.StrikeRecoil, { hold: 3 });
      this.player.sound(forwardStrikeSound, SoundPriority.blow, 'the strike forward lands');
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
