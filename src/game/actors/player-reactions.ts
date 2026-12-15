import { COMBAT_MOVES } from '../../data/actor-animations/combat.js';
import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import { requiredAt } from '../encoding.js';
import { ActionMode, LinkedState, sameIdentity } from './action.js';
import { ActorDirection, Facing } from '../entities/motion-rules.js';
import { ControlButton } from '../input/control-button.js';
import type { ActorFrame, ActorSequence } from './actor.js';
import { EntityKind } from '../entities/kinds.js';
import type { PlayerActor } from './player.js';

/**
 * Whether the player's heading and facing disagree, which swaps the left and right controls of a
 * held attack command. Original 0000:5706: a heading to the left (direction byte 255, negative)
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

    this.player.state.actionMode = ActionMode.Locked;
    this.player.face('attacker-direction');
    this.player.hurt(move.healthCost);

    for (const frame of move.fall) {
      yield this.player.presentFrame(frame);
    }

    if (this.player.isStaminaDepleted()) {
      this.player.sound(move.knockdownCue);

      do {
        yield this.player.presentFrame(move.deathHold);
      } while (this.player.repeat(move.deathHoldCycles));

      yield this.player.remove();

      return;
    }

    do {
      yield this.player.presentFrame(move.lieDown);
    } while (this.player.repeat(move.lieDownCycles));

    yield this.player.refresh();
  }

  *spinningHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.spinningHitReaction;

    this.player.restoreMusicAfterImpactSound();
    this.player.state.actionMode = ActionMode.Locked;
    this.player.face('backward');
    this.player.alignLinkedAnchor(move.alignShift);
    yield this.player.presentFrame(move.struck);
    yield this.player.presentFrame(move.opening);

    for (const turn of move.turns) {
      this.player.face('forward');
      yield this.player.presentFrame(turn.front);
      this.player.face('backward');

      for (const frame of turn.back) {
        yield this.player.presentFrame(frame);
      }
    }

    yield this.player.presentFrame(move.falling);
    this.player.sound(move.hitCue);
    this.player.hurt(this.selectInteractionDamage());
    yield this.player.presentFrame(move.fallen);

    do {
      yield this.player.presentFrame(move.getUp);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *impactReaction(): ActorSequence {
    const move = COMBAT_MOVES.impactReaction;

    this.player.restoreMusicAfterImpactSound();
    this.player.state.actionMode = ActionMode.Locked;
    this.player.alignLinkedAnchor(move.alignShift);
    yield this.player.presentFrame(move.struck);
    this.player.sound(move.hitCue);
    this.player.hurt(this.selectInteractionDamage());
    yield this.player.presentFrame(move.fallen);

    do {
      yield this.player.presentFrame(move.getUp);
    } while (this.player.commandUnchanged());

    yield this.player.refresh();
  }

  *deathAnimation(): ActorSequence {
    const move = COMBAT_MOVES.deathAnimation;

    this.player.restoreMusicAfterImpactSound();
    this.player.state.actionMode = ActionMode.Locked;

    for (const frame of move.fall) {
      yield this.player.presentFrame(frame);
    }

    this.player.sound(move.knockdownCue);

    do {
      yield this.player.presentFrame(move.lieDown);
    } while (this.player.repeat(move.lieDownCycles));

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
    const move = PLAYER_MOVES.slidingKnockdown;

    this.player.state.actionMode = ActionMode.Locked;
    this.player.face('attacker');

    for (const frame of move.slide) {
      yield this.player.presentFrame(frame);
    }

    this.player.hurt(move.healthCost);

    if (this.player.isStaminaDepleted()) {
      this.player.sound(move.knockdownCue);

      do {
        yield this.player.presentFrame(move.deathPose);
      } while (this.player.repeat(move.deathHoldCycles));

      yield this.player.remove();

      return;
    }

    for (const frame of move.getUp) {
      yield this.player.presentFrame(frame);
    }

    yield this.player.refresh();
  }

  selectInteractionDamage(): number {
    return requiredAt(
      this.player.game.definitions.interactions,
      this.player.state.interactionDescriptor,
    ).damage;
  }

  targetRoleIsFatty(): boolean {
    return this.player.game.entities.slot(this.player.state.targetSlot).role === EntityKind.Fatty;
  }

  /** Whether the player's current target is the bulldog. */
  playerTargetIsBulldog(): boolean {
    return (
      requiredAt(this.player.game.entities.items, this.player.game.entities.player.targetSlot)
        .role === EntityKind.Bulldog
    );
  }

  compareFacingAdjustedPlayerCommand(): boolean {
    const identity = this.player.control.lastSelection?.identity;
    const current = this.player.readSelection(this.player.services.controls).identity;

    if (identity?.kind !== 'input') {
      return sameIdentity(current, identity);
    }

    let expected = identity.buttons;

    if (expected >= ControlButton.Attack) {
      const reversed = headingOpposesFacing(this.player.state.direction, this.player.state.facing);

      if (reversed && expected & ControlButton.Horizontal) {
        expected ^= ControlButton.Horizontal;
      }
    }

    return current.kind === 'input' && current.buttons === expected;
  }
}
