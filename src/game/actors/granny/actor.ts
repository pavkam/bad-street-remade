import { fourFrameExit } from '../combat/locomotion.js';
import { moves, purseThrowChancePercent } from './moves.js';
import { SpawnBehavior } from '../action.js';
import type { ActorSequence, Starts } from '../actor.js';
import { CombatantActor } from '../combatant.js';
import { Interruption } from '../../playfield/slots.js';

/** What decides this enemy's choices; odds are percent: `chance(45)` is true in 45 rolls of a hundred. */
export const choices = {
  patrol: {
    /** Laps patrolled, in all. */
    patrolLaps: 6,
  },
  rewardCheck: {
    /**
     * Two successive rolls: the first this likely to land, the second not to, and she shows off the
     * purse; any other pair declines the show.
     */
    showOffPercent: 1,
  },
} as const;

/** Owns its behavior methods and mutable action context. */
export class GrannyActor extends CombatantActor {
  protected override readonly starts: Starts = {
    [SpawnBehavior.Default]: () => this.patrol(),
  };

  protected override *whenTimedOut(): ActorSequence {
    yield* fourFrameExit(this);
  }

  protected *patrol(): ActorSequence {
    this.face('partner');
    yield* this.walk();
    yield* this.walk();
    this.face('partner-bearing');
    this.setPurseChanceForAllGrannies();

    do {
      yield* this.rewardCheck();

      if (this.chance(this.throwChancePercent)) {
        if (!this.isBeyondEntryLimit()) {
          yield* this.turn();
          yield* this.projectileAttack();
        }

        yield this.refresh();

        return;
      }

      yield* this.walk();
    } while (this.carriedCountLeft(choices.patrol.patrolLaps));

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
    this.face('partner');

    yield* this.presentFrames(move.shakeSlowly);

    if (!this.isBeyondEntryLimit()) {
      this.launch(move.exclamationBubble);
    }

    yield* this.presentFrames(move.quickenShake);

    do {
      yield* this.presentFrames(move.shakeFast);
    } while (this.carriedCountLeft(move.fastShakes));

    this.setInterruption(Interruption.ByNothing);

    if (this.changeSize(move.liftOffSize)) {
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
    } while (this.carriedCountLeft(move.hovers));

    yield* this.presentFrames(move.descent);

    this.changeSize(move.restoreSize);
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
      this.face('partner');

      yield* this.presentFrames(move.turn);
    } while (this.carriedCountLeft(move.turns));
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
    return this.game.shared.throwChancePercent;
  }

  /**
   * The chance of throwing the purse grows with the bonus counter, one step per four counts. It is
   * one chance for all grannies, as in the original: the one to start her patrol last sets it, and
   * every granny rolls against it (tests/granny-shared-chance.test.mjs).
   */
  setPurseChanceForAllGrannies(): void {
    this.game.shared.throwChancePercent = purseThrowChancePercent(this.game.purse.chanceSteps);
  }

  /**
   * The bonus counter is capped at the maximum bonus (27) where it grows and floored at 0 where it
   * is spent. Remembers it and says whether it grew since the last look.
   */
  private recordBonusProgress(): boolean {
    return this.game.purse.noteGrowth();
  }

  /** Throwing the purse spends two counts of the bonus counter, down to zero. */
  private spendBonusProgress(): void {
    this.game.purse.spend();
  }
}
