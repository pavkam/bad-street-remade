import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
import { ANIMATION_CONTENT as playerContent } from '../../data/actor-animations/player.js';
import { INTERACTION_DAMAGE_BY_DEFINITION } from '../../data/entity-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ActionMode, ControlButton, Facing } from '../game-rules.js';
import type { ControlSource } from '../input/controls.js';
import {
  type ActionSelection,
  ActorSignal,
  Impact,
  sameIdentity,
  SpawnBehavior,
} from './action.js';
import type { ActorSequence } from './actor.js';
import { CombatantActor } from './combatant.js';
import { ACTOR_RULES } from './rule-values.js';
import { EntityKind } from '../entities/kinds.js';

/** Owns its behavior methods and mutable action context. */
const DEMO_INPUT_CHOICES = 16;
const MOVESET_LEVEL = {
  intro: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
} as const;

export class PlayerActor extends CombatantActor {
  override initialBehavior(mode: SpawnBehavior): ActionSelection {
    switch (mode) {
      case SpawnBehavior.Default:
        return this.inputSelection(0);
      default:
        throw new Error(`Unsupported initial behavior: ${mode}`);
    }
  }

  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockdown:
        return this.select(this.slidingKnockdown.bind(this), 'impact:Knockdown', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Linked:
        return this.select(this.heavyKnockdown.bind(this), 'impact:Linked', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.unsupportedResponse('impact:Airborne', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(this.spinningHitReaction.bind(this), 'impact:Lift', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.select(this.impactReaction.bind(this), 'impact:Combination', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Light:
        return this.inputSelection(ControlButton.Attack);
      case Impact.Stagger:
        return this.inputSelection(ControlButton.Attack | ControlButton.Up);
      case Impact.Knockback:
        return this.inputSelection(ControlButton.Attack | ControlButton.Down);
      case Impact.Forward:
        return this.inputSelection(ControlButton.Attack | ControlButton.Up | ControlButton.Down);
      case Impact.Upper:
        return this.inputSelection(ControlButton.Attack | ControlButton.Left);
      case Impact.HeldStrike:
        return this.inputSelection(ControlButton.Attack | ControlButton.Up | ControlButton.Left);
      case Impact.Low:
        return this.inputSelection(ControlButton.Attack | ControlButton.Down | ControlButton.Left);
      case Impact.Guard:
        return this.inputSelection(
          ControlButton.Attack | ControlButton.Up | ControlButton.Down | ControlButton.Left,
        );
      case Impact.Transform:
        return this.inputSelection(ControlButton.Attack | ControlButton.Right);
    }
  }

  override signalResponse(signal: ActorSignal): ActionSelection {
    switch (signal) {
      case ActorSignal.Jump:
        return this.select(this.heldCrouch.bind(this), 'signal:Jump', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.Blast:
        return this.select(this.heavyKnockdown.bind(this), 'signal:Blast', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.ThrowRelease:
        return this.unsupportedResponse('signal:ThrowRelease', { allowsLinkedFollowup: false });
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.deathAnimation.bind(this), 'death', { allowsLinkedFollowup: false });
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.slidingKnockdown.bind(this), 'timeout', {
      allowsLinkedFollowup: false,
      facingOnRefresh: Facing.Left,
    });
  }

  private attackMoveset(): {
    primary: () => ActorSequence;
    secondary: () => ActorSequence;
    sweep: boolean;
    risingKick: boolean;
  } {
    switch (this.stageVariant) {
      case MOVESET_LEVEL.intro:
        return {
          primary: this.forwardHitReaction.bind(this),
          secondary: this.restoreAssetAndRefresh.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.one:
        return {
          primary: this.combinationStrike.bind(this),
          secondary: this.forwardStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.two:
        return {
          primary: this.repeatedStrike.bind(this),
          secondary: this.liftStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.three:
        return {
          primary: this.risingStrike.bind(this),
          secondary: this.turningStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.four:
        return {
          primary: this.heldLinkedStrike.bind(this),
          secondary: this.extendedStrike.bind(this),
          sweep: true,
          risingKick: false,
        };
      case MOVESET_LEVEL.five:
        return {
          primary: this.jumpKick.bind(this),
          secondary: this.raisedStrike.bind(this),
          sweep: true,
          risingKick: true,
        };
      case MOVESET_LEVEL.six:
        return {
          primary: this.combinationStrike.bind(this),
          secondary: this.forwardStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.seven:
        return {
          primary: this.repeatedStrike.bind(this),
          secondary: this.liftStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.eight:
        return {
          primary: this.risingStrike.bind(this),
          secondary: this.turningStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.nine:
        return {
          primary: this.heldLinkedStrike.bind(this),
          secondary: this.extendedStrike.bind(this),
          sweep: false,
          risingKick: false,
        };
      case MOVESET_LEVEL.ten:
        return {
          primary: this.jumpKick.bind(this),
          secondary: this.raisedStrike.bind(this),
          sweep: false,
          risingKick: true,
        };
      default:
        throw new Error('Player has no level moveset');
    }
  }

  private inputSelection(buttons: number): ActionSelection {
    const identity = { kind: 'input', buttons } as const;
    const move = (method: () => ActorSequence): ActionSelection =>
      this.select(method, identity, {
        allowsLinkedFollowup:
          buttons !== ControlButton.Down && !(buttons & (ControlButton.Attack | ControlButton.Up)),
      });
    const up = Boolean(buttons & ControlButton.Up);
    const down = Boolean(buttons & ControlButton.Down);
    const left = Boolean(buttons & ControlButton.Left);
    const right = Boolean(buttons & ControlButton.Right);

    if (buttons & ControlButton.Attack) {
      const moveset = this.attackMoveset();

      if ((up && down) || (left && right)) {
        return this.unsupportedResponse(identity, { allowsLinkedFollowup: false });
      }

      if (down) {
        return move(this.forwardThrow.bind(this));
      }

      if (up) {
        if (left) {
          return move(this.idle.bind(this));
        }

        if (right) {
          return move(moveset.risingKick ? this.jumpKick.bind(this) : this.idle.bind(this));
        }

        return move(moveset.primary);
      }

      if (left) {
        return move(moveset.sweep ? this.sweep.bind(this) : this.idle.bind(this));
      }

      if (right) {
        return this.stageVariant === 0
          ? this.unsupportedResponse(identity, { allowsLinkedFollowup: false })
          : move(moveset.secondary);
      }

      return move(this.idle.bind(this));
    }

    if (left && right) {
      return move(this.heavyKnockdown.bind(this));
    }

    if (up && down) {
      return move(left ? this.slidingKnockdown.bind(this) : this.deathAnimation.bind(this));
    }

    if (down) {
      return move(this.heldCrouch.bind(this));
    }

    if (up) {
      return move(left || right ? this.runningJump.bind(this) : this.standingJump.bind(this));
    }

    return move(left || right ? this.walkWhileHeld.bind(this) : this.idle.bind(this));
  }

  protected override readSelection(controls: ControlSource): ActionSelection {
    let buttons: number;

    if (this.game.session.mode.kind === 'attract') {
      this.game.input.demoInputCountdown = (this.game.input.demoInputCountdown - 1) & BYTE_MASK;

      if (this.game.input.demoInputCountdown & BYTE_HIGH_BIT) {
        const choice = this.game.randomInteger(DEMO_INPUT_CHOICES);

        this.game.input.demoInputCountdown = requiredAt(
          this.game.definitions.demoInputs,
          choice,
        ).duration;
        this.game.input.demoInputMask = requiredAt(
          this.game.definitions.demoInputs,
          choice,
        ).controls;
      }

      buttons = this.game.input.demoInputMask;
    } else {
      this.game.input.readActiveControls(controls);
      buttons = requiredAt(
        this.game.input.players,
        this.game.session.activePlayerOrdinal - 1,
      ).controls;

      if (this.game.entities.classifyDirectionConflict(buttons).conflicting) {
        return this.control.lastSelection ?? this.defaultSelection;
      }

      if (
        buttons >= ControlButton.Attack &&
        this.state.facing !== Facing.Right &&
        buttons & ControlButton.Horizontal
      ) {
        buttons ^= ControlButton.Horizontal;
      }
    }

    return this.inputSelection(buttons);
  }

  protected *heavyKnockdown(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker-direction');
    this.hurt(combatContent.heavyKnockdown.healthCosts[0]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[0]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[1]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[2]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[3]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[4]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[5]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[6]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[7]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[8]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[9]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[10]);
    yield this.presentFrame(combatContent.heavyKnockdown.frames[11]);

    if (this.testEntityStaminaAtLeastOne().depleted) {
      this.sound(combatContent.heavyKnockdown.sounds[0]);

      cycle1: for (;;) {
        yield this.presentFrame(combatContent.heavyKnockdown.frames[12]);

        if (this.repeat(combatContent.heavyKnockdown.repeatCounts[0])) {
          continue cycle1;
        } else {
          yield this.remove();

          return;
        }
      }
    } else {
      cycle2: for (;;) {
        yield this.presentFrame(combatContent.heavyKnockdown.frames[13]);

        if (this.repeat(combatContent.heavyKnockdown.repeatCounts[1])) {
          continue cycle2;
        } else {
          yield this.refresh();

          return;
        }
      }
    }
  }

  protected *spinningHitReaction(): ActorSequence {
    this.restoreMusicAfterSequenceTwenty();
    this.state.actionMode = ActionMode.Locked;
    this.face('backward');
    this.alignLinkedAnchor(combatContent.spinningHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.spinningHitReaction.frames[0]);
    yield this.presentFrame(combatContent.spinningHitReaction.frames[1]);
    this.face('forward');
    yield this.presentFrame(combatContent.spinningHitReaction.frames[2]);
    this.face('backward');
    yield this.presentFrame(combatContent.spinningHitReaction.frames[3]);
    yield this.presentFrame(combatContent.spinningHitReaction.frames[4]);
    this.face('forward');
    yield this.presentFrame(combatContent.spinningHitReaction.frames[5]);
    this.face('backward');
    yield this.presentFrame(combatContent.spinningHitReaction.frames[6]);
    yield this.presentFrame(combatContent.spinningHitReaction.frames[7]);
    this.face('forward');
    yield this.presentFrame(combatContent.spinningHitReaction.frames[8]);
    this.face('backward');
    yield this.presentFrame(combatContent.spinningHitReaction.frames[9]);
    yield this.presentFrame(combatContent.spinningHitReaction.frames[10]);
    yield this.presentFrame(combatContent.spinningHitReaction.frames[11]);
    this.sound(combatContent.spinningHitReaction.sounds[0]);
    this.hurt(this.selectInteractionDamage());
    yield this.presentFrame(combatContent.spinningHitReaction.frames[12]);

    cycle1: for (;;) {
      yield this.presentFrame(combatContent.spinningHitReaction.frames[13]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *impactReaction(): ActorSequence {
    this.restoreMusicAfterSequenceTwenty();
    this.state.actionMode = ActionMode.Locked;
    this.alignLinkedAnchor(combatContent.impactReaction.shifts[0]);
    yield this.presentFrame(combatContent.impactReaction.frames[0]);
    this.sound(combatContent.impactReaction.sounds[0]);
    this.hurt(this.selectInteractionDamage());
    yield this.presentFrame(combatContent.impactReaction.frames[1]);

    cycle1: for (;;) {
      yield this.presentFrame(combatContent.impactReaction.frames[2]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *deathAnimation(): ActorSequence {
    this.restoreMusicAfterSequenceTwenty();
    this.state.actionMode = ActionMode.Locked;
    yield this.presentFrame(combatContent.deathAnimation.frames[0]);
    yield this.presentFrame(combatContent.deathAnimation.frames[1]);
    this.sound(combatContent.deathAnimation.sounds[0]);

    cycle1: for (;;) {
      yield this.presentFrame(combatContent.deathAnimation.frames[2]);

      if (this.repeat(combatContent.deathAnimation.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.remove();

        return;
      }
    }
  }

  protected *risingStrike(): ActorSequence {
    yield this.presentFrame(playerContent.risingStrike.frames[0]);
    this.nudge(playerContent.risingStrike.shifts[0]);
    yield this.presentFrame(playerContent.risingStrike.frames[1]);
    this.interact(playerContent.risingStrike.interactions[0]);
    this.nudge(playerContent.risingStrike.shifts[0]);
    yield this.presentFrame(playerContent.risingStrike.frames[2]);
    this.interact(playerContent.risingStrike.interactions[0]);
    this.nudge(playerContent.risingStrike.shifts[1]);
    yield this.presentFrame(playerContent.risingStrike.frames[3]);
    this.interact(playerContent.risingStrike.interactions[0]);
    this.nudge(playerContent.risingStrike.shifts[1]);
    yield this.presentFrame(playerContent.risingStrike.frames[4]);
    this.interact(playerContent.risingStrike.interactions[0]);
    this.nudge(playerContent.risingStrike.shifts[1]);
    yield this.presentFrame(playerContent.risingStrike.frames[5]);
    this.interact(playerContent.risingStrike.interactions[0]);
    this.nudge(playerContent.risingStrike.shifts[1]);
    yield this.presentFrame(playerContent.risingStrike.frames[6]);
    this.interact(playerContent.risingStrike.interactions[0]);
    this.nudge(playerContent.risingStrike.shifts[1]);
    yield this.presentFrame(playerContent.risingStrike.frames[7]);
    this.interact(playerContent.risingStrike.interactions[0]);

    cycle1: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.risingStrike.frames[8]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *forwardThrow(): ActorSequence {
    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(playerContent.forwardThrow.frames[0]);

    if (!this.interact(playerContent.forwardThrow.interactions[0])) {
      yield this.presentFrame(playerContent.forwardThrow.frames[1]);
      yield this.presentFrame(playerContent.forwardThrow.frames[2]);
      yield this.refresh();
    } else {
      phase1: {
        if (!this.comparePlayerTargetWithBulldog().matches) {
          break phase1;
        } else {
          this.spawn(playerContent.forwardThrow.spawns[0]);
          break phase1;
        }
      }

      yield this.presentFrame(playerContent.forwardThrow.frames[3]);

      cycle2: for (;;) {
        yield this.presentFrame(playerContent.forwardThrow.frames[4]);

        if (this.commandUnchanged()) {
          continue cycle2;
        } else {
          this.state.linkedState = 0;
          yield this.refresh();

          return;
        }
      }
    }
  }

  protected *sweep(): ActorSequence {
    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(playerContent.sweep.frames[0]);
    this.state.actionMode = ActionMode.Locked;
    this.nudge(playerContent.sweep.shifts[0]);
    yield this.presentFrame(playerContent.sweep.frames[1]);
    this.nudge(playerContent.sweep.shifts[1]);
    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(playerContent.sweep.frames[2]);
    yield this.presentFrame(playerContent.sweep.frames[3]);
    phase1: {
      if (!this.interact(playerContent.sweep.interactions[0])) {
        break phase1;
      } else {
        this.sound(playerContent.sweep.sounds[0]);
        break phase1;
      }
    }

    yield this.presentFrame(playerContent.sweep.frames[4]);

    cycle2: for (;;) {
      yield this.presentFrame(playerContent.sweep.frames[5]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        cycle3: for (;;) {
          this.state.linkedState = 0;
          yield this.presentFrame(playerContent.sweep.frames[6]);

          if (this.commandUnchanged()) {
            continue cycle3;
          } else {
            yield this.refresh();

            return;
          }
        }
      }
    }
  }

  protected *raisedStrike(): ActorSequence {
    yield this.presentFrame(playerContent.raisedStrike.frames[0]);
    phase1: {
      if (!this.interact(playerContent.raisedStrike.interactions[0])) {
        break phase1;
      } else {
        yield this.presentFrame(playerContent.raisedStrike.frames[1]);
        this.nudge(playerContent.raisedStrike.shifts[0]);
        yield this.presentFrame(playerContent.raisedStrike.frames[2]);
        this.nudge(playerContent.raisedStrike.shifts[1]);
        yield this.presentFrame(playerContent.raisedStrike.frames[3]);
        this.nudge(playerContent.raisedStrike.shifts[2]);
        yield this.presentFrame(playerContent.raisedStrike.frames[4]);

        if (this.targetRoleIsFatty()) {
          yield this.presentFrame(playerContent.raisedStrike.frames[5]);
          this.hurt(playerContent.raisedStrike.healthCosts[0]);
          this.sound(playerContent.raisedStrike.sounds[0]);
          yield this.presentFrame(playerContent.raisedStrike.frames[6]);
          yield this.presentFrame(playerContent.raisedStrike.frames[7]);
          yield this.presentFrame(playerContent.raisedStrike.frames[8]);
          yield this.presentFrame(playerContent.raisedStrike.frames[9]);
          yield this.refresh();

          return;
        }

        this.nudge(playerContent.raisedStrike.shifts[3]);
        yield this.presentFrame(playerContent.raisedStrike.frames[10]);
        break phase1;
      }
    }

    cycle2: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.raisedStrike.frames[11]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *liftStrike(): ActorSequence {
    this.nudge(playerContent.liftStrike.shifts[0]);
    yield this.presentFrame(playerContent.liftStrike.frames[0]);

    if (!this.interact(playerContent.liftStrike.interactions[0])) {
      this.nudge(playerContent.liftStrike.shifts[1]);

      cycle1: for (;;) {
        this.state.linkedState = 0;
        yield this.presentFrame(playerContent.liftStrike.frames[1]);

        if (this.commandUnchanged()) {
          continue cycle1;
        } else {
          yield this.refresh();

          return;
        }
      }
    } else {
      cycle2: for (;;) {
        this.sound(playerContent.liftStrike.sounds[0]);
        yield this.presentFrame(playerContent.liftStrike.frames[2]);
        yield this.presentFrame(playerContent.liftStrike.frames[3]);

        if (this.commandUnchanged()) {
          continue cycle2;
        } else {
          this.state.linkedState = 0;
          this.nudge(playerContent.liftStrike.shifts[1]);
          yield this.presentFrame(playerContent.liftStrike.frames[4]);
          yield this.refresh();

          return;
        }
      }
    }
  }

  protected *turningStrike(): ActorSequence {
    this.nudge(playerContent.turningStrike.shifts[0]);
    yield this.presentFrame(playerContent.turningStrike.frames[0]);
    phase1: {
      if (!this.interact(playerContent.turningStrike.interactions[0])) {
        this.state.linkedState = 0;
        this.nudge(playerContent.turningStrike.shifts[1]);
        break phase1;
      } else {
        yield this.presentFrame(playerContent.turningStrike.frames[1]);
        this.nudge(playerContent.turningStrike.shifts[2]);
        yield this.presentFrame(playerContent.turningStrike.frames[2]);
        this.nudge(playerContent.turningStrike.shifts[3]);
        yield this.presentFrame(playerContent.turningStrike.frames[3]);
        this.nudge(playerContent.turningStrike.shifts[4]);
        yield this.presentFrame(playerContent.turningStrike.frames[4]);
        break phase1;
      }
    }

    cycle2: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.turningStrike.frames[5]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *forwardStrike(): ActorSequence {
    this.broadcast(ActorSignal.ThrowRelease);
    this.nudge(playerContent.forwardStrike.shifts[0]);
    yield this.presentFrame(playerContent.forwardStrike.frames[0]);
    phase1: {
      if (!this.interact(playerContent.forwardStrike.interactions[0])) {
        this.nudge(playerContent.forwardStrike.shifts[1]);
        break phase1;
      } else {
        yield this.presentFrame(playerContent.forwardStrike.frames[1]);
        this.nudge(playerContent.forwardStrike.shifts[2]);
        yield this.presentFrame(playerContent.forwardStrike.frames[2]);
        this.sound(playerContent.forwardStrike.sounds[0]);
        this.nudge(playerContent.forwardStrike.shifts[3]);
        yield this.presentFrame(playerContent.forwardStrike.frames[3]);
        this.nudge(playerContent.forwardStrike.shifts[1]);
        yield this.presentFrame(playerContent.forwardStrike.frames[4]);
        break phase1;
      }
    }

    cycle2: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.forwardStrike.frames[5]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *extendedStrike(): ActorSequence {
    this.nudge(playerContent.extendedStrike.shifts[0]);
    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(playerContent.extendedStrike.frames[0]);
    this.nudge(playerContent.extendedStrike.shifts[1]);
    yield this.presentFrame(playerContent.extendedStrike.frames[1]);
    phase1: {
      if (!this.interact(playerContent.extendedStrike.interactions[0])) {
        break phase1;
      } else {
        this.sound(playerContent.extendedStrike.sounds[0]);
        yield this.presentFrame(playerContent.extendedStrike.frames[2]);
        break phase1;
      }
    }

    cycle2: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.extendedStrike.frames[3]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *combinationStrike(): ActorSequence {
    this.sound(playerContent.combinationStrike.sounds[0]);
    yield this.presentFrame(playerContent.combinationStrike.frames[0]);
    this.interact(playerContent.combinationStrike.interactions[0]);
    yield this.presentFrame(playerContent.combinationStrike.frames[1]);
    yield this.presentFrame(playerContent.combinationStrike.frames[2]);
    yield this.presentFrame(playerContent.combinationStrike.frames[3]);
    yield this.presentFrame(playerContent.combinationStrike.frames[4]);

    cycle1: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.combinationStrike.frames[5]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *jumpKick(): ActorSequence {
    this.sound(playerContent.jumpKick.sounds[0]);
    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(playerContent.jumpKick.frames[0]);
    yield this.presentFrame(playerContent.jumpKick.frames[1]);
    yield this.presentFrame(playerContent.jumpKick.frames[2]);
    yield this.presentFrame(playerContent.jumpKick.frames[3]);
    this.increaseEntityHeightByThirtyTwo();
    yield this.presentFrame(playerContent.jumpKick.frames[4]);
    this.interact(playerContent.jumpKick.interactions[0]);
    yield this.presentFrame(playerContent.jumpKick.frames[5]);
    this.interact(playerContent.jumpKick.interactions[0]);
    yield this.presentFrame(playerContent.jumpKick.frames[6]);
    this.interact(playerContent.jumpKick.interactions[0]);
    yield this.presentFrame(playerContent.jumpKick.frames[7]);
    this.interact(playerContent.jumpKick.interactions[0]);
    this.decreaseEntityHeightByThirtyTwo();
    yield this.presentFrame(playerContent.jumpKick.frames[8]);
    yield this.presentFrame(playerContent.jumpKick.frames[9]);
    yield this.presentFrame(playerContent.jumpKick.frames[10]);
    yield this.presentFrame(playerContent.jumpKick.frames[11]);
    yield this.presentFrame(playerContent.jumpKick.frames[12]);

    cycle1: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.jumpKick.frames[13]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *runningJump(): ActorSequence {
    this.sound(playerContent.runningJump.sounds[0]);

    if (
      this.decideAfter(() => {
        this.advanceJumpProgress();
      }, false)
    ) {
      yield this.presentFrame(playerContent.runningJump.frames[0]);
      yield this.presentFrame(playerContent.runningJump.frames[1]);
      yield this.presentFrame(playerContent.runningJump.frames[2]);
      yield this.presentFrame(playerContent.runningJump.frames[3]);
      yield this.presentFrame(playerContent.runningJump.frames[4]);
      yield this.presentFrame(playerContent.runningJump.frames[5]);
      yield this.presentFrame(playerContent.runningJump.frames[6]);
      yield this.presentFrame(playerContent.runningJump.frames[7]);
      yield this.presentFrame(playerContent.runningJump.frames[8]);
      yield this.presentFrame(playerContent.runningJump.frames[9]);
      yield this.presentFrame(playerContent.runningJump.frames[10]);
      yield this.presentFrame(playerContent.runningJump.frames[11]);
      yield this.presentFrame(playerContent.runningJump.frames[12]);
      this.sound(playerContent.runningJump.sounds[1]);
      yield this.presentFrame(playerContent.runningJump.frames[13]);
      yield this.refresh();
    } else if (this.compareJumpMomentumWithLongJumpThreshold().below) {
      yield this.presentFrame(playerContent.runningJump.frames[14]);
      yield this.presentFrame(playerContent.runningJump.frames[15]);
      yield this.presentFrame(playerContent.runningJump.frames[16]);
      yield this.presentFrame(playerContent.runningJump.frames[17]);
      yield this.presentFrame(playerContent.runningJump.frames[18]);
      yield this.presentFrame(playerContent.runningJump.frames[19]);
      yield this.presentFrame(playerContent.runningJump.frames[20]);
      yield this.presentFrame(playerContent.runningJump.frames[21]);
      yield this.presentFrame(playerContent.runningJump.frames[22]);
      yield this.presentFrame(playerContent.runningJump.frames[23]);
      yield this.presentFrame(playerContent.runningJump.frames[24]);
      this.sound(playerContent.runningJump.sounds[1]);
      yield this.presentFrame(playerContent.runningJump.frames[25]);
      yield this.refresh();
    } else if (this.compareJumpMomentumWithMaximum().below) {
      yield this.presentFrame(playerContent.runningJump.frames[26]);
      yield this.presentFrame(playerContent.runningJump.frames[27]);
      yield this.presentFrame(playerContent.runningJump.frames[28]);
      yield this.presentFrame(playerContent.runningJump.frames[29]);
      yield this.presentFrame(playerContent.runningJump.frames[30]);
      yield this.presentFrame(playerContent.runningJump.frames[31]);
      yield this.presentFrame(playerContent.runningJump.frames[32]);
      yield this.presentFrame(playerContent.runningJump.frames[33]);
      yield this.presentFrame(playerContent.runningJump.frames[34]);
      this.sound(playerContent.runningJump.sounds[1]);
      yield this.presentFrame(playerContent.runningJump.frames[35]);
      yield this.refresh();
    } else {
      yield this.presentFrame(playerContent.runningJump.frames[36]);
      yield this.presentFrame(playerContent.runningJump.frames[37]);
      yield this.presentFrame(playerContent.runningJump.frames[38]);
      yield this.presentFrame(playerContent.runningJump.frames[39]);
      yield this.presentFrame(playerContent.runningJump.frames[40]);
      yield this.presentFrame(playerContent.runningJump.frames[41]);
      yield this.presentFrame(playerContent.runningJump.frames[42]);
      this.sound(playerContent.runningJump.sounds[1]);
      yield this.presentFrame(playerContent.runningJump.frames[43]);
      yield this.refresh();
    }
  }

  protected *standingJump(): ActorSequence {
    this.sound(playerContent.standingJump.sounds[0]);
    this.broadcast(ActorSignal.Jump);

    if (
      this.decideAfter(() => {
        this.advanceJumpProgress();
      }, false)
    ) {
      yield this.presentFrame(playerContent.standingJump.frames[0]);
      yield this.presentFrame(playerContent.standingJump.frames[1]);
      yield this.presentFrame(playerContent.standingJump.frames[2]);
      yield this.presentFrame(playerContent.standingJump.frames[3]);
      yield this.presentFrame(playerContent.standingJump.frames[4]);
      yield this.presentFrame(playerContent.standingJump.frames[5]);
      yield this.presentFrame(playerContent.standingJump.frames[6]);
      yield this.presentFrame(playerContent.standingJump.frames[7]);
      yield this.presentFrame(playerContent.standingJump.frames[8]);
      yield this.presentFrame(playerContent.standingJump.frames[9]);
      yield this.presentFrame(playerContent.standingJump.frames[10]);
      yield this.presentFrame(playerContent.standingJump.frames[11]);
      yield this.presentFrame(playerContent.standingJump.frames[12]);
      this.sound(playerContent.standingJump.sounds[1]);
      yield this.presentFrame(playerContent.standingJump.frames[13]);
      yield this.refresh();
    } else if (this.compareJumpMomentumWithLongJumpThreshold().below) {
      yield this.presentFrame(playerContent.standingJump.frames[14]);
      yield this.presentFrame(playerContent.standingJump.frames[15]);
      yield this.presentFrame(playerContent.standingJump.frames[16]);
      yield this.presentFrame(playerContent.standingJump.frames[17]);
      yield this.presentFrame(playerContent.standingJump.frames[18]);
      yield this.presentFrame(playerContent.standingJump.frames[19]);
      yield this.presentFrame(playerContent.standingJump.frames[20]);
      yield this.presentFrame(playerContent.standingJump.frames[21]);
      yield this.presentFrame(playerContent.standingJump.frames[22]);
      yield this.presentFrame(playerContent.standingJump.frames[23]);
      yield this.presentFrame(playerContent.standingJump.frames[24]);
      this.sound(playerContent.standingJump.sounds[1]);
      yield this.presentFrame(playerContent.standingJump.frames[25]);
      yield this.refresh();
    } else if (this.compareJumpMomentumWithMaximum().below) {
      yield this.presentFrame(playerContent.standingJump.frames[26]);
      yield this.presentFrame(playerContent.standingJump.frames[27]);
      yield this.presentFrame(playerContent.standingJump.frames[28]);
      yield this.presentFrame(playerContent.standingJump.frames[29]);
      yield this.presentFrame(playerContent.standingJump.frames[30]);
      yield this.presentFrame(playerContent.standingJump.frames[31]);
      yield this.presentFrame(playerContent.standingJump.frames[32]);
      yield this.presentFrame(playerContent.standingJump.frames[33]);
      yield this.presentFrame(playerContent.standingJump.frames[34]);
      this.sound(playerContent.standingJump.sounds[1]);
      yield this.presentFrame(playerContent.standingJump.frames[35]);
      yield this.refresh();
    } else {
      yield this.presentFrame(playerContent.standingJump.frames[36]);
      yield this.presentFrame(playerContent.standingJump.frames[37]);
      yield this.presentFrame(playerContent.standingJump.frames[38]);
      yield this.presentFrame(playerContent.standingJump.frames[39]);
      yield this.presentFrame(playerContent.standingJump.frames[40]);
      yield this.presentFrame(playerContent.standingJump.frames[41]);
      yield this.presentFrame(playerContent.standingJump.frames[42]);
      this.sound(playerContent.standingJump.sounds[1]);
      yield this.presentFrame(playerContent.standingJump.frames[43]);
      yield this.refresh();
    }
  }

  protected *idle(): ActorSequence {
    yield this.presentFrame(playerContent.idle.frames[0]);
    yield this.refresh();
  }

  protected *heldCrouch(): ActorSequence {
    cycle1: for (;;) {
      yield this.presentFrame(playerContent.heldCrouch.frames[0]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *walkWhileHeld(): ActorSequence {
    this.face('forward');
    yield this.presentFrame(playerContent.walkWhileHeld.frames[0]);

    cycle1: for (;;) {
      if (!this.commandUnchanged()) {
        yield this.refresh();

        return;
      }

      yield this.presentFrame(playerContent.walkWhileHeld.frames[1]);

      if (!this.commandUnchanged()) {
        yield this.refresh();

        return;
      }

      yield this.presentFrame(playerContent.walkWhileHeld.frames[2]);

      if (!this.commandUnchanged()) {
        yield this.refresh();

        return;
      }

      yield this.presentFrame(playerContent.walkWhileHeld.frames[3]);

      if (!this.commandUnchanged()) {
        yield this.refresh();

        return;
      }

      yield this.presentFrame(playerContent.walkWhileHeld.frames[4]);
      continue cycle1;
    }
  }

  protected *repeatedStrike(): ActorSequence {
    this.face('forward');
    yield this.presentFrame(playerContent.repeatedStrike.frames[0]);

    if (!this.interact(playerContent.repeatedStrike.interactions[0])) {
      this.state.linkedState = 0;

      cycle1: for (;;) {
        this.state.linkedState = 0;
        yield this.presentFrame(playerContent.repeatedStrike.frames[1]);

        if (this.commandUnchanged()) {
          continue cycle1;
        } else {
          yield this.refresh();

          return;
        }
      }
    } else {
      yield this.presentFrame(playerContent.repeatedStrike.frames[2]);
      this.nudge(playerContent.repeatedStrike.shifts[0]);
      yield this.presentFrame(playerContent.repeatedStrike.frames[3]);
      this.face('backward');
      this.nudge(playerContent.repeatedStrike.shifts[1]);
      yield this.presentFrame(playerContent.repeatedStrike.frames[4]);

      cycle2: for (;;) {
        this.face('forward');
        yield this.presentFrame(playerContent.repeatedStrike.frames[5]);
        phase3: {
          if (!this.compareFacingAdjustedPlayerCommand()) {
            break phase3;
          } else {
            yield this.presentFrame(playerContent.repeatedStrike.frames[6]);
            this.nudge(playerContent.repeatedStrike.shifts[0]);
            yield this.presentFrame(playerContent.repeatedStrike.frames[7]);
            this.face('backward');
            this.nudge(playerContent.repeatedStrike.shifts[1]);
            yield this.presentFrame(playerContent.repeatedStrike.frames[8]);

            if (!this.compareFacingAdjustedPlayerCommand()) {
              break phase3;
            } else {
              yield this.presentFrame(playerContent.repeatedStrike.frames[9]);
              continue cycle2;
            }
          }
        }

        this.state.linkedState = 0;
        yield this.presentFrame(playerContent.repeatedStrike.frames[10]);
        yield this.presentFrame(playerContent.repeatedStrike.frames[11]);
        yield this.refresh();

        return;
      }
    }
  }

  protected *heldLinkedStrike(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.nudge(playerContent.heldLinkedStrike.shifts[0]);
    yield this.presentFrame(playerContent.heldLinkedStrike.frames[0]);
    phase1: {
      if (!this.interact(playerContent.heldLinkedStrike.interactions[0])) {
        break phase1;
      } else {
        yield this.presentFrame(playerContent.heldLinkedStrike.frames[1]);
        this.nudge(playerContent.heldLinkedStrike.shifts[1]);
        yield this.presentFrame(playerContent.heldLinkedStrike.frames[2]);
        this.sound(playerContent.heldLinkedStrike.sounds[0]);
        this.nudge(playerContent.heldLinkedStrike.shifts[2]);
        this.state.actionMode = ActionMode.Interruptible;

        if (this.targetRoleIsFatty()) {
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[3]);
          this.hurt(playerContent.heldLinkedStrike.healthCosts[0]);
          this.sound(playerContent.heldLinkedStrike.sounds[1]);
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[4]);
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[5]);
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[6]);
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[7]);
          yield this.refresh();

          return;
        }

        yield this.presentFrame(playerContent.heldLinkedStrike.frames[8]);
        yield this.presentFrame(playerContent.heldLinkedStrike.frames[9]);

        cycle2: for (;;) {
          this.sound(playerContent.heldLinkedStrike.sounds[0]);
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[10]);
          phase3: {
            if (!this.compareFacingAdjustedPlayerCommand()) {
              break phase3;
            } else {
              yield this.presentFrame(playerContent.heldLinkedStrike.frames[11]);

              if (!this.compareFacingAdjustedPlayerCommand()) {
                break phase3;
              } else {
                continue cycle2;
              }
            }
          }

          this.sound(playerContent.heldLinkedStrike.sounds[2]);
          this.state.linkedState = 0;
          this.nudge(playerContent.heldLinkedStrike.shifts[3]);
          yield this.presentFrame(playerContent.heldLinkedStrike.frames[12]);
          this.nudge(playerContent.heldLinkedStrike.shifts[4]);
          break phase1;
        }
      }
    }

    this.state.linkedState = 0;

    cycle4: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.heldLinkedStrike.frames[13]);

      if (this.commandUnchanged()) {
        continue cycle4;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  protected *slidingKnockdown(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield this.presentFrame(playerContent.slidingKnockdown.frames[0]);
    yield this.presentFrame(playerContent.slidingKnockdown.frames[1]);
    yield this.presentFrame(playerContent.slidingKnockdown.frames[2]);
    yield this.presentFrame(playerContent.slidingKnockdown.frames[3]);
    yield this.presentFrame(playerContent.slidingKnockdown.frames[4]);
    this.hurt(playerContent.slidingKnockdown.healthCosts[0]);

    if (this.testEntityStaminaAtLeastOne().depleted) {
      this.sound(playerContent.slidingKnockdown.sounds[0]);

      cycle1: for (;;) {
        yield this.presentFrame(playerContent.slidingKnockdown.frames[5]);

        if (this.repeat(playerContent.slidingKnockdown.repeatCounts[0])) {
          continue cycle1;
        } else {
          yield this.remove();

          return;
        }
      }
    } else {
      yield this.presentFrame(playerContent.slidingKnockdown.frames[6]);
      yield this.presentFrame(playerContent.slidingKnockdown.frames[7]);
      yield this.presentFrame(playerContent.slidingKnockdown.frames[8]);
      yield this.presentFrame(playerContent.slidingKnockdown.frames[9]);
      yield this.presentFrame(playerContent.slidingKnockdown.frames[10]);
      yield this.refresh();
    }
  }

  increaseEntityHeightByThirtyTwo(): {
    height: number;
    withinRange: boolean;
  } {
    const total = this.state.y + ACTOR_RULES.heightStep;
    const height = total & BYTE_MASK;

    this.state.y = height & ACTOR_RULES.byteMask;

    return { height, withinRange: total <= ACTOR_RULES.byteMask };
  }

  decreaseEntityHeightByThirtyTwo(): {
    height: number;
    belowRange: boolean;
  } {
    const oldHeight = this.state.y;
    const height = (oldHeight - ACTOR_RULES.heightStep) & BYTE_MASK;

    this.state.y = height & ACTOR_RULES.byteMask;

    return { height, belowRange: oldHeight < ACTOR_RULES.heightStep };
  }

  testEntityStaminaAtLeastOne(): {
    stamina: number;
    depleted: boolean;
  } {
    const stamina = this.state.health;

    return { stamina, depleted: stamina === 0 || Boolean(stamina & BYTE_HIGH_BIT) };
  }

  compareJumpMomentumWithLongJumpThreshold(): {
    below: boolean;
    equal: boolean;
  } {
    const value = this.game.entities.jumpMomentum;

    return {
      below: value < ACTOR_RULES.longJumpThreshold,
      equal: value === ACTOR_RULES.longJumpThreshold,
    };
  }

  compareJumpMomentumWithMaximum(): {
    below: boolean;
    saturated: boolean;
  } {
    const value = this.game.entities.jumpMomentum;

    return { below: value < ACTOR_RULES.byteMask, saturated: value === ACTOR_RULES.byteMask };
  }

  targetRoleIsFatty(): boolean {
    return requiredAt(this.game.entities.items, this.state.targetSlot).role === EntityKind.Fatty;
  }

  comparePlayerTargetWithBulldog(): {
    role: number;
    matches: boolean;
  } {
    const role = requiredAt(
      this.game.entities.items,
      requiredAt(this.game.entities.items, this.game.entities.playerEntitySlot).targetSlot,
    ).role;

    return { role, matches: role === EntityKind.Bulldog };
  }

  selectInteractionDamage(): number {
    const value = requiredAt(INTERACTION_DAMAGE_BY_DEFINITION, this.state.interactionDescriptor);

    return value;
  }

  compareFacingAdjustedPlayerCommand(): boolean {
    const identity = this.control.lastSelection?.identity;
    const current = this.readSelection(this.services.controls).identity;

    if (identity?.kind !== 'input') {
      return sameIdentity(current, identity);
    }

    let expected = identity.buttons;

    if (expected >= ACTOR_RULES.attackButton) {
      const direction = this.state.direction;
      const facing = this.state.facing;
      const reversed =
        direction & BYTE_HIGH_BIT
          ? facing === Facing.Right
          : direction !== (facing === Facing.Right ? 0 : 1);

      if (reversed && expected & ACTOR_RULES.horizontalControls) {
        expected ^= ACTOR_RULES.horizontalControls;
      }
    }

    return current.kind === 'input' && current.buttons === expected;
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *shortPunch(): ActorSequence {
    this.sound(playerContent.shortPunch.sounds[0]);
    yield this.presentFrame(playerContent.shortPunch.frames[0]);
    phase1: {
      if (!this.interact(playerContent.shortPunch.interactions[0])) {
        break phase1;
      } else {
        yield this.presentFrame(playerContent.shortPunch.frames[1]);
        break phase1;
      }
    }

    cycle2: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.shortPunch.frames[2]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *alternatePunch(): ActorSequence {
    this.sound(playerContent.alternatePunch.sounds[0]);
    yield this.presentFrame(playerContent.alternatePunch.frames[0]);
    phase1: {
      if (!this.interact(playerContent.alternatePunch.interactions[0])) {
        break phase1;
      } else {
        yield this.presentFrame(playerContent.alternatePunch.frames[1]);
        break phase1;
      }
    }

    cycle2: for (;;) {
      this.state.linkedState = 0;
      yield this.presentFrame(playerContent.alternatePunch.frames[2]);

      if (this.commandUnchanged()) {
        continue cycle2;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *shortStrike(): ActorSequence {
    this.nudge(playerContent.shortStrike.shifts[0]);
    yield this.presentFrame(playerContent.shortStrike.frames[0]);
    this.nudge(playerContent.shortStrike.shifts[1]);
    yield this.presentFrame(playerContent.shortStrike.frames[1]);
    this.nudge(playerContent.shortStrike.shifts[2]);

    cycle1: for (;;) {
      yield this.presentFrame(playerContent.shortStrike.frames[2]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }
}
