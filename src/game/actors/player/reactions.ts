import { COMBAT_MOVES } from '../shared/combat-moves.js';
import { moves } from './moves.js';
import { Interruption, LinkedState, sameIdentity } from '../action.js';
import { ActorDirection, Facing } from '../../entities/motion-rules.js';
import type { ActorFrame, ActorSequence } from '../actor.js';
import { EntityKind } from '../../entities/kinds.js';
import type { Entity } from '../../entities/pool.js';
import type { PlayerActor } from './actor.js';

/**
 * Whether the player's heading and facing disagree, which swaps the left and right controls of a
 * held attack command. A heading to the left (direction byte 255, negative)
 * disagrees with facing right; any other heading (0, right) is compared with the facing byte itself
 * (right 0, left 1), so a heading to the right disagrees with facing left. The original never
 * compares with 255 there: the heading byte is 0 or 255, so the left case is the first branch.
 */
export function headingOpposesFacing(direction: number, facing: Facing): boolean {
  return direction === ActorDirection.Left ? facing === Facing.Right : facing === Facing.Left;
}

/** Player reactions: being struck, falling, sliding and dying. */
export class PlayerReactionMoves {
  constructor(private readonly player: PlayerActor) {}

  *heavyKnockdown(): ActorSequence {
    const move = COMBAT_MOVES.heavyKnockdown;

    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('attacker-direction');
    this.player.loseStamina(move.healthCost);

    yield* this.player.presentFrames(move.fall);

    if (this.player.isStaminaDepleted()) {
      this.player.sound(move.knockdownCue);

      const deathHoldCycles = this.player.countedPasses(move.deathHoldCycles);

      do {
        yield this.player.presentFrame(move.deathHold);
      } while (deathHoldCycles.another());

      yield this.player.remove();

      return;
    }

    const lieDownCycles = this.player.countedPasses(move.lieDownCycles);

    do {
      yield this.player.presentFrame(move.lieDown);
    } while (lieDownCycles.another());

    yield this.player.refresh();
  }

  *spinningHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.spinningHitReaction;

    this.player.restoreMusicAfterImpactSound();
    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('backward');
    this.player.alignLinkedAnchor(move.alignPose);
    yield this.player.presentFrame(move.struck);
    yield this.player.presentFrame(move.opening);

    for (const turn of move.turns) {
      this.player.face('forward');
      yield this.player.presentFrame(turn.front);
      this.player.face('backward');

      yield* this.player.presentFrames(turn.back);
    }

    yield this.player.presentFrame(move.falling);
    this.player.sound(move.hitCue);
    this.player.loseStamina(this.selectInteractionDamage());
    yield this.player.presentFrame(move.fallen);

    do {
      yield this.player.presentFrame(move.getUp);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *impactReaction(): ActorSequence {
    const move = COMBAT_MOVES.impactReaction;

    this.player.restoreMusicAfterImpactSound();
    this.player.setInterruption(Interruption.ByNothing);
    this.player.alignLinkedAnchor(move.alignPose);
    yield this.player.presentFrame(move.struck);
    this.player.sound(move.hitCue);
    this.player.loseStamina(this.selectInteractionDamage());
    yield this.player.presentFrame(move.fallen);

    do {
      yield this.player.presentFrame(move.getUp);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *deathAnimation(): ActorSequence {
    const move = COMBAT_MOVES.deathAnimation;

    this.player.restoreMusicAfterImpactSound();
    this.player.setInterruption(Interruption.ByNothing);

    yield* this.player.presentFrames(move.fall);

    this.player.sound(move.knockdownCue);

    const lieDownCycles = this.player.countedPasses(move.lieDownCycles);

    do {
      yield this.player.presentFrame(move.lieDown);
    } while (lieDownCycles.another());

    yield this.player.remove();
  }

  /** Holds the ready pose until the command changes, then hands control back to the player. */
  *settle(pose: ActorFrame): ActorSequence {
    do {
      this.player.state.linkedState = LinkedState.Released;
      yield this.player.presentFrame(pose);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *slidingKnockdown(): ActorSequence {
    const move = moves.slidingKnockdown;

    this.player.setInterruption(Interruption.ByNothing);
    this.player.face('attacker');

    yield* this.player.presentFrames(move.slide);

    this.player.loseStamina(move.healthCost);

    if (this.player.isStaminaDepleted()) {
      this.player.sound(move.knockdownCue);

      const deathHoldCycles = this.player.countedPasses(move.deathHoldCycles);

      do {
        yield this.player.presentFrame(move.deathPose);
      } while (deathHoldCycles.another());

      yield this.player.remove();

      return;
    }

    yield* this.player.presentFrames(move.getUp);

    yield this.player.refresh();
  }

  selectInteractionDamage(): number {
    const struckBy = this.player.state.struckBy;

    // Every damage read follows a strike, which sets struckBy (the only caller of requestImpact is
    // Actor.strike); the original would have read the first hit's damage here.
    if (struckBy === undefined) {
      throw new RangeError('The player has not been struck by a hit');
    }

    return struckBy.damage;
  }

  /** The actor the player is attacking; a player that has attacked no one has none. */
  private targetOf(player: Entity): Entity {
    if (player.target === undefined) {
      throw new RangeError('The player has no target');
    }

    return player.target;
  }

  targetRoleIsFatty(): boolean {
    return this.targetOf(this.player.state).role === EntityKind.Fatty;
  }

  /** Whether the player's current target is the bulldog. */
  playerTargetIsBulldog(): boolean {
    return this.targetOf(this.player.game.entities.player).role === EntityKind.Bulldog;
  }

  compareFacingAdjustedPlayerCommand(): boolean {
    const identity = this.player.control.lastSelection?.identity;
    const current = this.player.readSelection(this.player.services.controls).identity;

    if (identity?.kind !== 'input') {
      return sameIdentity(current, identity);
    }

    let expected = identity.buttons;

    if (expected.attack) {
      const reversed = headingOpposesFacing(this.player.state.direction, this.player.state.facing);

      if (reversed && expected.horizontal) {
        expected = expected.mirrored();
      }
    }

    return current.kind === 'input' && current.buttons.equals(expected);
  }
}
