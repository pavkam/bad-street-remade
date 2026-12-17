import { punch } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { InteractionId } from '../../../combat/hits.js';
import type { UnitSequence } from '../../unit.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';

const { poses } = sheet;

/** Two short punches, of which the first can hit. */
export class CombinationStrike extends Attack {
  override *perform(): UnitSequence {
    this.player.sound(punch, SoundPriority.blow, 'the player punches');
    yield this.show(poses.ShortPunch);
    this.player.strike({ definition: InteractionId.Stagger, contactAhead: 44 });
    yield this.show(poses.ShortPunch, { hold: 2 });
    yield this.show(poses.Ready, { hold: 2 });
    yield this.show(poses.AlternatePunch, { hold: 3 });
    yield this.show(poses.Ready);
    yield* this.settle();
  }
}
