import { punch } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { hit } from '../../hit.js';
import { Impact } from '../../impact.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** Two short punches, of which the first can hit. */
export class CombinationStrike extends Attack {
  static readonly hit = hit(Impact.Stagger, { height: 56, near: 48, far: 88, contactAhead: 44 });

  override *perform(): UnitSequence {
    this.player.sound(punch, SoundPriority.blow, 'the player punches');
    yield this.show(poses.ShortPunch);
    this.player.strike(CombinationStrike.hit);
    yield this.show(poses.ShortPunch, { milliseconds: 111 });
    yield this.show(poses.Ready, { milliseconds: 111 });
    yield this.show(poses.AlternatePunch, { milliseconds: 167 });
    yield this.show(poses.Ready);
    yield* this.settle();
  }
}
