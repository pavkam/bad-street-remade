import { simulationSteps } from '../../../timing.js';
import { spinningHit } from '../../../sounds/index.js';
import { SoundPriority } from '../../sound-priority.js';
import { sheet } from '../poses.js';
import { Action } from '../actions/action.js';
import type { UnitSequence } from '../../unit-script.js';

const { poses } = sheet;
const DEATH_POSE_MS = 111;

/** What a blow, or the end, does to the player. He does not choose it, and nothing breaks in on it. */
export abstract class Reaction extends Action {
  /** Keep refreshing the grounded pose at its own cadence until the hold ends. */
  protected *stayDown(duration: number, milliseconds: number): UnitSequence {
    const cycles = this.player.countedPasses(
      Math.ceil(simulationSteps(duration) / simulationSteps(milliseconds)),
    );

    do {
      yield this.show(poses.Grounded, { milliseconds });
    } while (cycles.another());
  }

  /** He lies on the ground for a while, then the life is over. */
  protected *lieDead(): UnitSequence {
    yield* this.stayDown(this.player.game.rules.player.deathHoldMilliseconds, DEATH_POSE_MS);
    yield this.player.remove();
  }

  /** He falls back, is hurt by whatever struck, and stands ready until the order changes. */
  protected *fallFromBlow(): UnitSequence {
    yield this.show(poses.FallingBack, { ground: true });
    this.player.sound(spinningHit, SoundPriority.heavyHit, 'a blow spins the player round');
    this.player.loseStamina(this.damageOfBlow());
    yield this.show(poses.FallingBack, { milliseconds: 111 });

    do {
      yield this.show(poses.Ready);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  /** What the blow that struck him costs, in health. */
  private damageOfBlow(): number {
    const struckBy = this.player.state.blow.by;

    // Unit.receiveHit records the blow before the pending reaction runs.
    if (struckBy === undefined) {
      throw new RangeError('The player has not been struck by a hit');
    }

    return struckBy.damage;
  }
}
