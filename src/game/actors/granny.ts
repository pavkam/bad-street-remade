import { GRANNY_MOVES } from '../../data/actor-animations/granny.js';
import { REWARD_OPERANDS } from '../../data/entity-rules.js';
import { requiredAt } from '../encoding.js';
import { ActionMode, Facing } from '../game-rules.js';
import { type ActionSelection, SpawnBehavior } from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';
import { ACTOR_RULES } from './rule-values.js';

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
        if (!this.compareEntityXWithWrapDependentLimit().below) {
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

    if (this.recordBonusProgress().increased) {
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

    if (!this.compareEntityXWithWrapDependentLimit().below) {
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

  selectRewardChance(): {
    operand: number;
    secondBitSet: boolean;
  } {
    const value = this.game.session.active.bonusCounter;
    const operand = requiredAt(REWARD_OPERANDS, value >>> 2);

    this.game.entities.rewardThreshold = operand & ACTOR_RULES.byteMask;

    return { operand, secondBitSet: Boolean(value & 2) };
  }

  recordBonusProgress(): {
    previous: number;
    current: number;
    increased: boolean;
    equal: boolean;
  } {
    const previous = this.game.session.active.rewardCounter;
    const current = this.game.session.active.bonusCounter;

    this.game.session.active.rewardCounter = current & ACTOR_RULES.byteMask;

    return { previous, current, increased: previous < current, equal: previous === current };
  }

  spendBonusProgress(): {
    value: number;
    clamped: boolean;
  } {
    const previous = this.game.session.active.bonusCounter;
    const value = Math.max(0, previous - 2);

    this.game.session.active.bonusCounter = value & ACTOR_RULES.byteMask;

    return { value, clamped: previous < 2 };
  }
}
