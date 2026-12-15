import { GRANNY_MOVES, purseThrowThreshold } from '../../data/actor-animations/granny.js';
import { ActionMode, type ActionSelection, SpawnBehavior } from './action.js';
import { Facing } from '../entities/motion-rules.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';

/** Owns its behavior methods and mutable action context. */
export class GrannyActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.select(this.grannyPatrol.bind(this), 'spawn:default');
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.fourFrameExit.bind(this), 'timeout', {
      facingOnRefresh: Facing.Left,
    });
  }

  protected *grannyPatrol(): ActorSequence {
    this.face('linked');
    yield* this.grannyWalk();
    yield* this.grannyWalk();
    this.face('linked-bearing');
    this.selectRewardChance();

    do {
      yield* this.grannyRewardCheck();

      if (this.randomAtLeast(this.rewardThreshold)) {
        if (!this.passesEntryLimit()) {
          yield* this.grannyTurn();
          yield* this.grannyProjectileAttack();
        }

        yield this.refresh();

        return;
      }

      yield* this.grannyWalk();
    } while (this.repeat(GRANNY_MOVES.grannyPatrol.patrolLaps));

    yield this.refresh();
  }

  protected *grannyRewardCheck(): ActorSequence {
    const move = GRANNY_MOVES.grannyRewardCheck;

    if (this.recordBonusProgress()) {
      this.spawn(move.earnedBonusBubble);

      return;
    }

    // The show needs one roll to pass and the immediately following roll to fail.
    if (!this.randomAtLeast(move.showOffThreshold) || this.randomAtLeast(move.showOffThreshold)) {
      return;
    }

    this.face('linked');

    for (const frame of move.shakeSlowly) {
      yield this.presentFrame(frame);
    }

    if (!this.passesEntryLimit()) {
      this.spawn(move.exclamationBubble);
    }

    for (const frame of move.quickenShake) {
      yield this.presentFrame(frame);
    }

    do {
      for (const frame of move.shakeFast) {
        yield this.presentFrame(frame);
      }
    } while (this.repeat(move.extraFastShakes));

    this.state.actionMode = ActionMode.Locked;

    if (this.replaceAsset(move.liftOffVariant)) {
      for (const frame of move.lift) {
        yield this.presentFrame(frame);
      }

      do {
        for (const frame of move.hover) {
          yield this.presentFrame(frame);
        }
      } while (this.repeat(move.extraHovers));

      for (const frame of move.descent) {
        yield this.presentFrame(frame);
      }

      this.replaceAsset(move.restoreVariant);
    }

    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(move.walkStep);

    for (const frame of move.shakeDown) {
      yield this.presentFrame(frame);
    }
  }

  protected *grannyWalk(): ActorSequence {
    for (const frame of GRANNY_MOVES.grannyWalk.stride) {
      yield this.presentFrame(frame);
    }
  }

  protected *grannyTurn(): ActorSequence {
    const move = GRANNY_MOVES.grannyTurn;

    yield this.presentFrame(move.windUp);
    yield this.presentFrame(move.raise);

    do {
      this.sound(move.turnCue);
      this.face('linked');

      for (const frame of move.turn) {
        yield this.presentFrame(frame);
      }
    } while (this.repeat(move.extraTurns));
  }

  protected *grannyProjectileAttack(): ActorSequence {
    const move = GRANNY_MOVES.grannyProjectileAttack;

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
   * The bonus counter is capped at RULES.maximumBonus (27) where it grows and floored at 0 where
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
