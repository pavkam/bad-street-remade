import { knockdown } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import { Reaction } from './reaction.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** He falls and stays down. */
export class Death extends Reaction {
  override *perform(): UnitSequence {
    this.player.endHeldStrikeSound();
    this.player.setInterruption(Interruption.ByNothing);
    yield this.show(poses.FallingBack, { hold: 2, ground: true });
    yield this.show(poses.FallingSeated, { hold: 2 });
    this.player.sound(knockdown, SoundPriority.finish, 'the player goes down');
    yield* this.lieDead();
  }
}
