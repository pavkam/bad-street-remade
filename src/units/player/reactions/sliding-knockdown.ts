import { knockdown } from '../../../sounds/knockdown.js';
import { Interruption } from '../../state.js';
import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Reaction } from './reaction.js';

const { poses } = sheet;

/** He slides to a stop on the ground; with no stamina left the fall is fatal. */
export class SlidingKnockdown extends Reaction {
  override *perform(): ActorSequence {
    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('attacker');
    yield this.show(poses.Grounded, { ground: true, speed: 12 });
    yield this.show(poses.Grounded, { speed: 9 });
    yield this.show(poses.Grounded, { speed: 6 });
    yield this.show(poses.Grounded, { speed: 3 });
    yield this.show(poses.Grounded, { stop: true });
    this.player.loseStamina(this.player.game.rules.player.knockdownStamina);

    if (this.player.isStaminaDepleted()) {
      this.player.sound(knockdown);
      yield* this.lieDead();

      return;
    }

    yield this.show(poses.Grounded, { hold: 4 });
    yield this.show(poses.Grounded, { hold: 4 });
    yield this.show(poses.Grounded, { hold: 4 });
    yield this.show(poses.Grounded, { hold: 4 });
    yield this.show(poses.FallingSeated, { hold: 2 });
    yield this.player.refresh();
  }
}
