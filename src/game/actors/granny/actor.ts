import { moves, purseThrowThreshold } from './moves.js';
import { ActionMode, type ActionSelection, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** Owns its behavior methods and mutable action context. */
export class GrannyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.patrol.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.fourFrameExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *patrol(): ActorSequence {
    this.face('linked');
    yield* this.walk();
    yield* this.walk();
    this.face('linked-bearing');
    this.selectRewardChance();

    do {
      yield* this.rewardCheck();

      if (this.randomAtLeast(this.rewardThreshold)) {
        if (!this.passesEntryLimit()) {
          yield* this.turn();
          yield* this.projectileAttack();
        }

        yield this.refresh();

        return;
      }

      yield* this.walk();
    } while (this.repeat(moves.patrol.patrolLaps));

    yield this.refresh();
  }

  protected *rewardCheck(): ActorSequence {
    const move = moves.rewardCheck;

    if (this.recordBonusProgress()) {
      this.spawn(move.earnedBonusBubble);

      return;
    }

    // The show needs one roll to pass and the immediately following roll to fail.
    if (!this.randomAtLeast(move.showOffThreshold) || this.randomAtLeast(move.showOffThreshold)) {
      return;
    }

    yield* this.showOff(move);
  }

  /** She shakes the purse, faster and faster, and may rise from the ground, until she walks on. */
  private *showOff(move: typeof moves.rewardCheck): ActorSequence {
    this.face('linked');

    yield* this.presentFrames(move.shakeSlowly);

    if (!this.passesEntryLimit()) {
      this.spawn(move.exclamationBubble);
    }

    yield* this.presentFrames(move.quickenShake);

    do {
      yield* this.presentFrames(move.shakeFast);
    } while (this.repeat(move.extraFastShakes));

    this.state.actionMode = ActionMode.Locked;

    if (this.replaceAsset(move.liftOffVariant)) {
      yield* this.liftOff(move);
    }

    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(move.walkStep);

    yield* this.presentFrames(move.shakeDown);
  }

  private *liftOff(move: typeof moves.rewardCheck): ActorSequence {
    yield* this.presentFrames(move.lift);

    do {
      yield* this.presentFrames(move.hover);
    } while (this.repeat(move.extraHovers));

    yield* this.presentFrames(move.descent);

    this.replaceAsset(move.restoreVariant);
  }

  protected *walk(): ActorSequence {
    yield* this.presentFrames(moves.walk.stride);
  }

  protected *turn(): ActorSequence {
    const move = moves.turn;

    yield this.presentFrame(move.windUp);
    yield this.presentFrame(move.raise);

    do {
      this.sound(move.turnCue);
      this.face('linked');

      yield* this.presentFrames(move.turn);
    } while (this.repeat(move.extraTurns));
  }

  protected *projectileAttack(): ActorSequence {
    const move = moves.projectileAttack;

    yield this.presentFrame(move.aim);

    if (this.spawn(move.purse)) {
      this.sound(move.throwCue);
      this.spendBonusProgress();
    }

    yield this.presentFrame(move.follow);
  }

  /** The chance of throwing the purse grows with the bonus counter, one step per four counts. */
  selectRewardChance(): void {
    this.game.entities.rewardThreshold = purseThrowThreshold(
      this.game.session.active.bonusCounter >>> 2,
    );
  }

  /**
   * The bonus counter is capped at the maximum bonus (27) where it grows and floored at 0 where
   * it is spent, so it and its remembered copy always fit a byte. Remembers it and says whether it
   * grew since the last look.
   */
  recordBonusProgress(): boolean {
    const previous = this.game.session.active.rewardCounter;
    const current = this.game.session.active.bonusCounter;

    this.game.session.active.rewardCounter = current;

    return previous < current;
  }

  /** Throwing the purse spends two counts of the bonus counter, down to zero. */
  spendBonusProgress(): void {
    this.game.session.active.bonusCounter = Math.max(0, this.game.session.active.bonusCounter - 2);
  }
}
