import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
import { PLAYER_MOVES } from '../../data/actor-animations/player.js';
import type { JumpArc, JumpArcs, MoveStep } from '../../data/actor-animations/types.js';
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
import type { ActorFrame, ActorSequence } from './actor.js';
import type { ActorInteraction } from './game-actor.js';
import { CombatantActor } from './combatant.js';
import { ACTOR_RULES } from './rule-values.js';
import { EntityKind } from '../entities/kinds.js';

/** Owns its behavior methods and mutable action context. */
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
          facingOnRefresh: Facing.Left,
        });
      case Impact.Linked:
        return this.select(this.heavyKnockdown.bind(this), 'impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.unsupportedResponse('impact:Airborne', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(this.spinningHitReaction.bind(this), 'impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.select(this.impactReaction.bind(this), 'impact:Combination', {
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
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.Blast:
        return this.select(this.heavyKnockdown.bind(this), 'signal:Blast', {
          facingOnRefresh: Facing.Right,
        });
      case ActorSignal.ThrowRelease:
        return this.unsupportedResponse('signal:ThrowRelease');
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.deathAnimation.bind(this), 'death');
  }

  protected override timeoutResponse(): ActionSelection {
    return this.select(this.slidingKnockdown.bind(this), 'timeout', {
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
        allowsLinkedFollowup: buttons !== ControlButton.Down,
      });
    const up = Boolean(buttons & ControlButton.Up);
    const down = Boolean(buttons & ControlButton.Down);
    const left = Boolean(buttons & ControlButton.Left);
    const right = Boolean(buttons & ControlButton.Right);

    if (buttons & ControlButton.Attack) {
      const moveset = this.attackMoveset();

      if ((up && down) || (left && right)) {
        return this.unsupportedResponse(identity);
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
          ? this.unsupportedResponse(identity)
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
      buttons = this.game.input.readDemoButtons();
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

  /** Shows each step's pose after its shift, striking with `hit` after every pose when given. */
  protected *playSteps(steps: readonly MoveStep[], hit?: ActorInteraction): ActorSequence {
    for (const step of steps) {
      if (step.shiftBefore !== undefined) {
        this.nudge(step.shiftBefore);
      }

      yield this.presentFrame(step.frame);

      if (hit !== undefined) {
        this.interact(hit);
      }
    }
  }

  /** Holds the ready pose until the command changes, then hands control back to the player. */
  protected *settle(pose: ActorFrame): ActorSequence {
    do {
      this.state.linkedState = 0;
      yield this.presentFrame(pose);
    } while (this.commandUnchanged());

    yield this.refresh();
  }

  protected *risingStrike(): ActorSequence {
    const move = PLAYER_MOVES.risingStrike;

    yield this.presentFrame(move.windUp);
    yield* this.playSteps(move.arc, move.hit);
    yield* this.settle(move.landing);
  }

  protected *forwardThrow(): ActorSequence {
    const move = PLAYER_MOVES.forwardThrow;

    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(move.grab);

    if (!this.interact(move.hit)) {
      for (const frame of move.whiff) {
        yield this.presentFrame(frame);
      }

      yield this.refresh();

      return;
    }

    if (this.comparePlayerTargetWithBulldog().matches) {
      this.spawn(move.dogBubble);
    }

    yield this.presentFrame(move.holdExtend);

    do {
      yield this.presentFrame(move.holdReach);
    } while (this.commandUnchanged());

    this.state.linkedState = 0;
    yield this.refresh();
  }

  protected *sweep(): ActorSequence {
    const move = PLAYER_MOVES.sweep;

    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(move.guard);
    this.state.actionMode = ActionMode.Locked;
    this.nudge(move.crouchShift);
    yield this.presentFrame(move.crouch);
    this.nudge(move.returnShift);
    this.state.actionMode = ActionMode.Interruptible;
    yield this.presentFrame(move.turn);
    yield this.presentFrame(move.kick);

    if (this.interact(move.hit)) {
      this.sound(move.hitCue);
    }

    yield this.presentFrame(move.kickHold);

    do {
      yield this.presentFrame(move.recover);
    } while (this.commandUnchanged());

    yield* this.settle(move.settle);
  }

  protected *raisedStrike(): ActorSequence {
    const move = PLAYER_MOVES.raisedStrike;

    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield* this.playSteps(move.follow);

      if (this.targetRoleIsFatty()) {
        yield this.presentFrame(move.fattyStrain);
        this.hurt(move.fattyHealthCost);
        this.sound(move.fattyHurtCue);

        for (const frame of move.fattyCollapse) {
          yield this.presentFrame(frame);
        }

        yield this.refresh();

        return;
      }

      this.nudge(move.dropShift);
      yield this.presentFrame(move.drop);
    }

    yield* this.settle(move.settle);
  }

  protected *liftStrike(): ActorSequence {
    const move = PLAYER_MOVES.liftStrike;

    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (!this.interact(move.hit)) {
      this.nudge(move.pullBackShift);
      yield* this.settle(move.missSettle);

      return;
    }

    do {
      this.sound(move.hitCue);
      yield this.presentFrame(move.drive);
      yield this.presentFrame(move.kneeDrive);
    } while (this.commandUnchanged());

    this.state.linkedState = 0;
    this.nudge(move.pullBackShift);
    yield this.presentFrame(move.finish);
    yield this.refresh();
  }

  protected *turningStrike(): ActorSequence {
    const move = PLAYER_MOVES.turningStrike;

    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield* this.playSteps(move.follow);
    } else {
      this.nudge(move.missShift);
    }

    yield* this.settle(move.settle);
  }

  protected *forwardStrike(): ActorSequence {
    const move = PLAYER_MOVES.forwardStrike;

    this.broadcast(ActorSignal.ThrowRelease);
    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.extension);
      this.nudge(move.recoilShift);
      yield this.presentFrame(move.recoil);
      this.sound(move.hitCue);
      this.nudge(move.bendShift);
      yield this.presentFrame(move.bend);
      this.nudge(move.pullBackShift);
      yield this.presentFrame(move.returnPose);
    } else {
      this.nudge(move.pullBackShift);
    }

    yield* this.settle(move.settle);
  }

  protected *extendedStrike(): ActorSequence {
    const move = PLAYER_MOVES.extendedStrike;

    this.nudge(move.reachShift);
    this.broadcast(ActorSignal.ThrowRelease);
    yield this.presentFrame(move.reach);
    this.nudge(move.punchShift);
    yield this.presentFrame(move.punch);

    if (this.interact(move.hit)) {
      this.sound(move.hitCue);
      yield this.presentFrame(move.followThrough);
    }

    yield* this.settle(move.settle);
  }

  protected *combinationStrike(): ActorSequence {
    const move = PLAYER_MOVES.combinationStrike;

    this.sound(move.strikeCue);
    yield this.presentFrame(move.strike);
    this.interact(move.hit);

    for (const frame of move.followThrough) {
      yield this.presentFrame(frame);
    }

    yield* this.settle(move.settle);
  }

  protected *jumpKick(): ActorSequence {
    const move = PLAYER_MOVES.jumpKick;

    this.sound(move.takeoffCue);
    this.broadcast(ActorSignal.ThrowRelease);

    for (const frame of move.launch) {
      yield this.presentFrame(frame);
    }

    // The player's vertical position is raised by a fixed height step while the kick can hit.
    this.increaseEntityHeightByThirtyTwo();

    for (const frame of move.kick) {
      yield this.presentFrame(frame);
      this.interact(move.hit);
    }

    this.decreaseEntityHeightByThirtyTwo();

    for (const frame of move.descent) {
      yield this.presentFrame(frame);
    }

    yield this.presentFrame(move.landing);
    yield* this.settle(move.settle);
  }

  /** Picks the trajectory from the momentum built up, drawing the jump's progress first. */
  protected selectJumpArc(jumps: JumpArcs): JumpArc {
    if (
      this.decideAfter(() => {
        this.advanceJumpProgress();
      }, false)
    ) {
      return jumps.highTuck;
    }

    if (this.compareJumpMomentumWithLongJumpThreshold().below) {
      return jumps.lowTuck;
    }

    return this.compareJumpMomentumWithMaximum().below ? jumps.highRaised : jumps.lowRaised;
  }

  /** Flies the arc, sounds the landing just before the landing pose, then hands back control. */
  protected *flyJump(jump: JumpArc, landingCue: number): ActorSequence {
    for (const frame of jump.arc) {
      yield this.presentFrame(frame);
    }

    this.sound(landingCue);
    yield this.presentFrame(jump.landing);
    yield this.refresh();
  }

  protected *runningJump(): ActorSequence {
    const move = PLAYER_MOVES.runningJump;

    this.sound(move.takeoffCue);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  protected *standingJump(): ActorSequence {
    const move = PLAYER_MOVES.standingJump;

    this.sound(move.takeoffCue);
    this.broadcast(ActorSignal.Jump);
    yield* this.flyJump(this.selectJumpArc(move.jumps), move.landingCue);
  }

  protected *idle(): ActorSequence {
    yield this.presentFrame(PLAYER_MOVES.idle.stance);
    yield this.refresh();
  }

  protected *heldCrouch(): ActorSequence {
    do {
      yield this.presentFrame(PLAYER_MOVES.heldCrouch.crouch);
    } while (this.commandUnchanged());

    yield this.refresh();
  }

  protected *walkWhileHeld(): ActorSequence {
    const move = PLAYER_MOVES.walkWhileHeld;

    this.face('forward');
    yield this.presentFrame(move.stand);

    for (;;) {
      for (const frame of move.stride) {
        if (!this.commandUnchanged()) {
          yield this.refresh();

          return;
        }

        yield this.presentFrame(frame);
      }
    }
  }

  /** One swing of the repeated strike: wind up, swing forward, then recover facing back. */
  protected *swing(
    move: typeof PLAYER_MOVES.repeatedStrike,
    round: typeof PLAYER_MOVES.repeatedStrike.firstSwing,
  ): ActorSequence {
    yield this.presentFrame(round.windUp);
    this.nudge(move.swingShift);
    yield this.presentFrame(round.swing);
    this.face('backward');
    this.nudge(move.swingBackShift);
    yield this.presentFrame(round.recover);
  }

  protected *repeatedStrike(): ActorSequence {
    const move = PLAYER_MOVES.repeatedStrike;

    this.face('forward');
    yield this.presentFrame(move.strike);

    if (!this.interact(move.hit)) {
      yield* this.settle(move.missSettle);

      return;
    }

    yield* this.swing(move, move.firstSwing);

    for (;;) {
      this.face('forward');
      yield this.presentFrame(move.readyBetweenSwings);

      if (!this.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield* this.swing(move, move.nextSwing);

      if (!this.compareFacingAdjustedPlayerCommand()) {
        break;
      }

      yield this.presentFrame(move.beforeNextSwing);
    }

    this.state.linkedState = 0;

    for (const frame of move.finish) {
      yield this.presentFrame(frame);
    }

    yield this.refresh();
  }

  protected *heldLinkedStrike(): ActorSequence {
    const move = PLAYER_MOVES.heldLinkedStrike;

    this.state.actionMode = ActionMode.Locked;
    this.nudge(move.lungeShift);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.grab);
      this.nudge(move.recoilShift);
      yield this.presentFrame(move.recoil);
      this.sound(move.liftCue);
      this.nudge(move.liftShift);
      this.state.actionMode = ActionMode.Interruptible;

      if (this.targetRoleIsFatty()) {
        yield this.presentFrame(move.fattyStrain);
        this.hurt(move.fattyHealthCost);
        this.sound(move.fattyHurtCue);

        for (const frame of move.fattyCollapse) {
          yield this.presentFrame(frame);
        }

        yield this.refresh();

        return;
      }

      for (const frame of move.heave) {
        yield this.presentFrame(frame);
      }

      for (;;) {
        this.sound(move.liftCue);
        yield this.presentFrame(move.hold);

        if (!this.compareFacingAdjustedPlayerCommand()) {
          break;
        }

        yield this.presentFrame(move.holdLifted);

        if (!this.compareFacingAdjustedPlayerCommand()) {
          break;
        }
      }

      this.sound(move.throwCue);
      this.state.linkedState = 0;
      this.nudge(move.throwShift);
      yield this.presentFrame(move.throwPose);
      this.nudge(move.recoverShift);
    }

    yield* this.settle(move.settle);
  }

  protected *slidingKnockdown(): ActorSequence {
    const move = PLAYER_MOVES.slidingKnockdown;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');

    for (const frame of move.slide) {
      yield this.presentFrame(frame);
    }

    this.hurt(move.healthCost);

    if (this.testEntityStaminaAtLeastOne().depleted) {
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
    const move = PLAYER_MOVES.shortPunch;

    this.sound(move.strikeCue);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.followThrough);
    }

    yield* this.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *alternatePunch(): ActorSequence {
    const move = PLAYER_MOVES.alternatePunch;

    this.sound(move.strikeCue);
    yield this.presentFrame(move.strike);

    if (this.interact(move.hit)) {
      yield this.presentFrame(move.followThrough);
    }

    yield* this.settle(move.settle);
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *shortStrike(): ActorSequence {
    const move = PLAYER_MOVES.shortStrike;

    this.nudge(move.lungeShift);
    yield this.presentFrame(move.lunge);
    this.nudge(move.recoilShift);
    yield this.presentFrame(move.recoil);
    this.nudge(move.recoverShift);

    do {
      yield this.presentFrame(move.recover);
    } while (this.commandUnchanged());

    yield this.refresh();
  }
}
