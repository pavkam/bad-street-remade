import { knockdown } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { Interruption } from '../../state.js';
import { sheet } from '../poses.js';
import { Reaction } from './reaction.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;

/** He slides to a stop on the ground; with no stamina left the fall is fatal. */
export class SlidingKnockdown extends Reaction {
  override *perform(): UnitSequence {
    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('attacker');
    yield this.show(poses.Grounded, { ground: true, speed: 12 });
    yield this.show(poses.Grounded, { speed: 9 });
    yield this.show(poses.Grounded, { speed: 6 });
    yield this.show(poses.Grounded, { speed: 3 });
    yield this.show(poses.Grounded, { stop: true });
    this.player.loseStamina(this.player.game.rules.player.knockdownStamina);

    if (this.player.isStaminaDepleted()) {
      this.player.sound(knockdown, SoundPriority.finish, 'the player goes down');
      yield* this.lieDead();

      return;
    }

    yield this.show(poses.Grounded, { milliseconds: 222 });
    yield this.show(poses.Grounded, { milliseconds: 222 });
    yield this.show(poses.Grounded, { milliseconds: 222 });
    yield this.show(poses.Grounded, { milliseconds: 222 });
    yield this.show(poses.FallingSeated, { milliseconds: 111 });
    yield this.player.refresh();
  }
}
