import { lowHit } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { UnitSignal } from '../../signal.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** How far he draws back before the long punch. */
const REACH_SHIFT = 10;

/** Draws back for one long punch. */
export class ExtendedStrike extends Attack {
  static readonly hit = hit(Impact.Forward, { height: 56, near: 46, far: 86, contactAhead: 44 });

  override *perform(): UnitSequence {
    this.player.nudge(-REACH_SHIFT);
    this.player.broadcast(UnitSignal.ThrowRelease);
    yield this.show(poses.OverheadReach, { milliseconds: 111 });
    this.player.nudge(REACH_SHIFT);
    yield this.show(poses.AirPunch, { milliseconds: 111 });

    if (this.player.strike(ExtendedStrike.hit)) {
      this.player.sound(lowHit, SoundPriority.heavyHit, 'the long punch lands');
      yield this.show(poses.AirPunch, { milliseconds: 111 });
    }

    yield* this.settle();
  }
}
