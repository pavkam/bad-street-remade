import { punch } from '../../../sounds/punch.js';
import { InteractionId } from '../../../combat/hits.js';
import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Attack } from './attack.js';

const { poses } = sheet;

/** Two short punches, of which the first can hit. */
export class CombinationStrike extends Attack {
  override *perform(): ActorSequence {
    this.player.sound(punch);
    yield this.show(poses.ShortPunch);
    this.player.strike({ definition: InteractionId.Stagger, contactAhead: 44 });
    yield this.show(poses.ShortPunch, { hold: 2 });
    yield this.show(poses.Ready, { hold: 2 });
    yield this.show(poses.AlternatePunch, { hold: 3 });
    yield this.show(poses.Ready);
    yield* this.settle();
  }
}
