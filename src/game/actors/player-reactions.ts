import { COMBAT_MOVES } from '../../data/actor-animations/combat.js';
import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import { requiredAt } from '../encoding.js';
import { ActionMode, ActorDirection, Facing, LinkedState } from '../game-rules.js';
import { sameIdentity } from './action.js';
import type { ActorFrame, ActorSequence } from './actor.js';
import { EntityKind } from '../entities/kinds.js';
import { CombatantActor } from './combatant.js';

/** Control masks from this value up include an attack button. */
const ATTACK_BUTTON = 16;
/** The left and right control bits (4 and 8), swapped when the player is hit from behind. */
const HORIZONTAL_CONTROLS = 12;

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
export abstract class PlayerReactions extends CombatantActor {
  protected *heavyKnockdown(): ActorSequence {
    const move = COMBAT_MOVES.heavyKnockdown;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker-direction');
    this.hurt(move.healthCost);

    for (const frame of move.fall) {
      yield this.presentFrame(frame);
    }

    if (this.isStaminaDepleted()) {
      this.sound(move.knockdownCue);

      do {
        yield this.presentFrame(move.deathHold);
      } while (this.repeat(move.deathHoldCycles));

      yield this.remove();

      return;
    }

    do {
      yield this.presentFrame(move.lieDown);
    } while (this.repeat(move.lieDownCycles));

    yield this.refresh();
  }

  protected *spinningHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.spinningHitReaction;

    this.restoreMusicAfterImpactSound();
    this.state.actionMode = ActionMode.Locked;
    this.face('backward');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.struck);
    yield this.presentFrame(move.opening);

    for (const turn of move.turns) {
      this.face('forward');
      yield this.presentFrame(turn.front);
      this.face('backward');

      for (const frame of turn.back) {
        yield this.presentFrame(frame);
      }
    }

    yield this.presentFrame(move.falling);
    this.sound(move.hitCue);
    this.hurt(this.selectInteractionDamage());
    yield this.presentFrame(move.fallen);

    do {
      yield this.presentFrame(move.getUp);
    } while (this.commandUnchanged());

    yield this.refresh();
  }

  protected *impactReaction(): ActorSequence {
    const move = COMBAT_MOVES.impactReaction;

    this.restoreMusicAfterImpactSound();
    this.state.actionMode = ActionMode.Locked;
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.struck);
    this.sound(move.hitCue);
    this.hurt(this.selectInteractionDamage());
    yield this.presentFrame(move.fallen);

    do {
      yield this.presentFrame(move.getUp);
    } while (this.commandUnchanged());

    yield this.refresh();
  }

  protected *deathAnimation(): ActorSequence {
    const move = COMBAT_MOVES.deathAnimation;

    this.restoreMusicAfterImpactSound();
    this.state.actionMode = ActionMode.Locked;

    for (const frame of move.fall) {
      yield this.presentFrame(frame);
    }

    this.sound(move.knockdownCue);

    do {
      yield this.presentFrame(move.lieDown);
    } while (this.repeat(move.lieDownCycles));

    yield this.remove();
  }

  /** Holds the ready pose until the command changes, then hands control back to the player. */
  protected *settle(pose: ActorFrame): ActorSequence {
    do {
      this.state.linkedState = LinkedState.Released;
      yield this.presentFrame(pose);
    } while (this.commandUnchanged());

    yield this.refresh();
  }

  protected *slidingKnockdown(): ActorSequence {
    const move = PLAYER_MOVES.slidingKnockdown;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');

    for (const frame of move.slide) {
      yield this.presentFrame(frame);
    }

    this.hurt(move.healthCost);

    if (this.isStaminaDepleted()) {
      this.sound(move.knockdownCue);

      do {
        yield this.presentFrame(move.deathPose);
      } while (this.repeat(move.deathHoldCycles));

      yield this.remove();

      return;
    }

    for (const frame of move.getUp) {
      yield this.presentFrame(frame);
    }

    yield this.refresh();
  }

  selectInteractionDamage(): number {
    return requiredAt(this.game.definitions.interactions, this.state.interactionDescriptor).damage;
  }

  targetRoleIsFatty(): boolean {
    return this.game.entities.slot(this.state.targetSlot).role === EntityKind.Fatty;
  }

  /** Whether the player's current target is the bulldog. */
  playerTargetIsBulldog(): boolean {
    return (
      requiredAt(this.game.entities.items, this.game.entities.player.targetSlot).role ===
      EntityKind.Bulldog
    );
  }

  compareFacingAdjustedPlayerCommand(): boolean {
    const identity = this.control.lastSelection?.identity;
    const current = this.readSelection(this.services.controls).identity;

    if (identity?.kind !== 'input') {
      return sameIdentity(current, identity);
    }

    let expected = identity.buttons;

    if (expected >= ATTACK_BUTTON) {
      const reversed = headingOpposesFacing(this.state.direction, this.state.facing);

      if (reversed && expected & HORIZONTAL_CONTROLS) {
        expected ^= HORIZONTAL_CONTROLS;
      }
    }

    return current.kind === 'input' && current.buttons === expected;
  }
}
