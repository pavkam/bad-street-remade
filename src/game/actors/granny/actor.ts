import { GameParameters } from '../../parameters.js';
import { fourFrameExit } from '../combat/locomotion.js';
import { moves, purseThrowChancePercent } from './moves.js';
import { type ActionSelection, Interruption, SpawnBehavior } from '../action.js';
import { Facing } from '../../entities/motion-rules.js';
import type { ActorSequence } from '../actor.js';
import { CombatantActor } from '../combatant.js';

/** What decides this enemy's choices (see `GameParameters.enemies`). */
const choices = GameParameters.enemies.granny;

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

  override timeoutResponse(): ActionSelection {
    return this.select(() => fourFrameExit(this), 'timeout', {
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

      if (this.chance(this.throwChancePercent)) {
        if (!this.passesEntryLimit()) {
          yield* this.turn();
          yield* this.projectileAttack();
        }

        yield this.refresh();

        return;
      }

      yield* this.walk();
    } while (this.sharedCountLeft(choices.patrol.patrolLaps));

    yield this.refresh();
  }

  protected *rewardCheck(): ActorSequence {
    const move = moves.rewardCheck;

    if (this.recordBonusProgress()) {
      this.launch(move.earnedBonusBubble);

      return;
    }

    // The show needs one roll to pass and the immediately following roll to fail.
    if (
      !this.chance(choices.rewardCheck.showOffPercent) ||
      this.chance(choices.rewardCheck.showOffPercent)
    ) {
      return;
    }

    yield* this.showOff(move);
  }

  /** She shakes the purse, faster and faster, and may rise from the ground, until she walks on. */
  private *showOff(move: typeof moves.rewardCheck): ActorSequence {
    this.face('linked');

    yield* this.presentFrames(move.shakeSlowly);

    if (!this.passesEntryLimit()) {
      this.launch(move.exclamationBubble);
    }

    yield* this.presentFrames(move.quickenShake);

    do {
      yield* this.presentFrames(move.shakeFast);
    } while (this.sharedCountLeft(move.fastShakes));

    this.setInterruption(Interruption.ByNothing);

    if (this.replaceAsset(move.liftOffVariant)) {
      yield* this.liftOff(move);
    }

    this.setInterruption(Interruption.ByAnything);
    yield this.presentFrame(move.walkStep);

    yield* this.presentFrames(move.shakeDown);
  }

  private *liftOff(move: typeof moves.rewardCheck): ActorSequence {
    yield* this.presentFrames(move.lift);

    do {
      yield* this.presentFrames(move.hover);
    } while (this.sharedCountLeft(move.hovers));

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
    } while (this.sharedCountLeft(move.turns));
  }

  protected *projectileAttack(): ActorSequence {
    const move = moves.projectileAttack;

    yield this.presentFrame(move.aim);

    if (this.launch(move.purse)) {
      this.sound(move.throwCue);
      this.spendBonusProgress();
    }

    yield this.presentFrame(move.follow);
  }

  /** The chance every granny rolls against (see `GrannyShared`). */
  get throwChancePercent(): number {
    return this.game.sharedByKind.granny.throwChancePercent;
  }

  /** The chance of throwing the purse grows with the bonus counter, one step per four counts. */
  selectRewardChance(): void {
    this.game.sharedByKind.granny.throwChancePercent = purseThrowChancePercent(
      this.game.purse.chanceSteps,
    );
  }

  /**
   * The bonus counter is capped at the maximum bonus (27) where it grows and floored at 0 where
   * it is spent, so it and its remembered copy always fit a byte. Remembers it and says whether it
   * grew since the last look.
   */
  recordBonusProgress(): boolean {
    return this.game.purse.noteGrowth();
  }

  /** Throwing the purse spends two counts of the bonus counter, down to zero. */
  spendBonusProgress(): void {
    this.game.purse.spend();
  }
}
