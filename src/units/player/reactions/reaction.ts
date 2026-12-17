import { spinningHit } from '../../../sounds/spinning-hit.js';
import type { ActorSequence } from '../../actor.js';
import { sheet } from '../poses.js';
import { Action } from '../actions/action.js';

const { poses } = sheet;

/** What a blow, or the end, does to the player. He does not choose it, and nothing breaks in on it. */
export abstract class Reaction extends Action {
  /** He lies on the ground for a while, then the life is over. */
  protected *lieDead(): ActorSequence {
    const cycles = this.player.countedPasses(this.player.game.rules.player.deathHoldRounds);

    do {
      yield this.show(poses.Grounded, { hold: 2 });
    } while (cycles.another());

    yield this.player.remove();
  }

  /** He falls back, is hurt by whatever struck, and stands ready until the order changes. */
  protected *fallFromBlow(): ActorSequence {
    yield this.show(poses.FallingBack, { ground: true });
    this.player.sound(spinningHit);
    this.player.loseStamina(this.damageOfBlow());
    yield this.show(poses.FallingBack, { hold: 2 });

    do {
      yield this.show(poses.Ready);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  /** What the blow that struck him costs, in health. */
  private damageOfBlow(): number {
    const struckBy = this.player.state.blow.by;

    // Every damage read follows a strike, which sets struckBy (the only caller of requestImpact is
    // Actor.strike); the original would have read the first hit's damage here.
    if (struckBy === undefined) {
      throw new RangeError('The player has not been struck by a hit');
    }

    return struckBy.damage;
  }
}
