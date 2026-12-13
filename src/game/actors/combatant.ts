import { EntityKind } from '../entities/kinds.js';
import { COMBAT_MOVES } from '../../data/actor-animations/combat.js';
import type { MoveStep } from '../../data/actor-animations/types.js';
import { ANIMATION_CONTENT as effectsContent } from '../../data/actor-animations/effects.js';
import { MAFIOSO_MOVES } from '../../data/actor-animations/mafioso.js';
import { ANIMATION_CONTENT as movementContent } from '../../data/actor-animations/movement.js';
import { ANIMATION_CONTENT as playerContent } from '../../data/actor-animations/player.js';
import { VARIANT_TIMERS } from '../../data/entity-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ActionMode, Facing, SoundSequence } from '../game-rules.js';
import { type ActionSelection, Impact } from './action.js';
import type { ActorSequence } from './actor.js';
import type { ActorInteraction } from './game-actor.js';
import { GameActor } from './game-actor.js';
import { ACTOR_RULES } from './rule-values.js';

/** Shared behavior for this actor family. */
export abstract class CombatantActor extends GameActor {
  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockdown:
        return this.timeoutResponse();
      case Impact.Linked:
        return this.select(this.linkedHitReaction.bind(this), 'impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.select(this.airborneHitReaction.bind(this), 'impact:Airborne', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(this.heldLiftReaction.bind(this), 'impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.select(this.heldComboReaction.bind(this), 'impact:Combination', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Light:
        return this.select(this.smallHitReaction.bind(this), 'impact:Light');
      case Impact.Stagger:
        return this.select(this.stoppedHitReaction.bind(this), 'impact:Stagger');
      case Impact.Knockback:
        return this.select(this.linkedKnockback.bind(this), 'impact:Knockback');
      case Impact.Forward:
        return this.select(this.forwardHitReaction.bind(this), 'impact:Forward');
      case Impact.Upper:
        return this.select(this.upperHitReaction.bind(this), 'impact:Upper');
      case Impact.HeldStrike:
        return this.select(this.heldStrikeReaction.bind(this), 'impact:HeldStrike');
      case Impact.Low:
        return this.select(this.lowHitReaction.bind(this), 'impact:Low');
      case Impact.Guard:
        return this.select(this.heldGuard.bind(this), 'impact:Guard');
      case Impact.Transform:
        return this.select(this.transformedHitReaction.bind(this), 'impact:Transform');
    }
  }

  protected override deathResponse(): ActionSelection {
    return this.select(this.timedRemoval.bind(this), 'death');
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

  /** The shove along the ground that ends most hit reactions, ending on the recovery pose. */
  protected *skidAway(skid: typeof COMBAT_MOVES.lowHitReaction.skid): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.useReactiveBoundaryMode();
    this.clearSceneBoundaryResponse();
    this.nudge(skid.launch.shiftBefore);
    yield this.presentFrame(skid.launch.frame);
    this.nudge(skid.glide.shiftBefore);
    yield this.presentFrame(skid.glide.frame);
    this.markSceneBoundaryResponse();
    this.nudge(skid.stop.shiftBefore);
    yield this.presentFrame(skid.stop.frame);
    this.useNormalBoundaryMode();
    yield this.presentFrame(skid.recover);
  }

  /** Flies back, lands, slides while the attacker keeps hold, then gets up and hands back control. */
  protected *knockedBack(
    move: typeof COMBAT_MOVES.linkedKnockback | typeof COMBAT_MOVES.timeoutKnockback,
  ): ActorSequence {
    this.nudge(move.backShift);
    this.alignLinkedAnchor(move.awayShift);
    yield this.presentFrame(move.knockedBack);
    this.sound(move.hitCue);
    this.nudge(move.awayShift);
    yield this.presentFrame(move.landing);

    do {
      yield this.presentFrame(move.slide);
    } while (this.linkedActionActive());

    yield this.presentFrame(move.getUp);
    yield this.refresh();
  }

  protected *linkedKnockback(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield* this.knockedBack(COMBAT_MOVES.linkedKnockback);
  }

  protected *lowHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.lowHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.sound(move.hitCue);
    yield this.presentFrame(move.struck);
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield this.presentFrame(move.flinch);
    yield* this.skidAway(move.skid);
    yield this.refresh();
  }

  protected *upperHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.upperHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.struck);
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield* this.skidAway(move.skid);
    yield this.refresh();
  }

  protected *heldLiftReaction(): ActorSequence {
    const move = COMBAT_MOVES.heldLiftReaction;

    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishLiftReaction',
      create: () => this.finishLiftReaction(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.grabbed);

    if (this.replaceAsset(move.heldVariant)) {
      this.react('always', () => !this.compareLinkedEntityCommand().matches, {
        name: 'restoreLiftAsset',
        create: () => this.restoreLiftAsset(),
      });
      yield* this.playSteps(move.lift);

      if (this.currentRoleIsFatty()) {
        this.restoreMusicAfterSequenceTwenty();

        if (this.replaceAsset(move.restoreVariant)) {
          this.setPlayerSideFromEntityProjectedX();

          for (const frame of move.fattyStruggle) {
            yield this.presentFrame(frame);
          }

          yield this.refresh();

          return;
        }
      } else {
        this.nudge(move.slamShift);
        yield this.presentFrame(move.slamDrop);
        this.stopReaction('always');
        this.hurt(move.healthCost);
        this.award(move.scoreAward);

        do {
          yield this.presentFrame(move.slam);
        } while (this.repeat(move.slamCycles));

        this.replaceAsset(move.restoreVariant);
      }
    }

    yield this.presentFrame(move.released);
    yield this.refresh();
  }

  protected *restoreLiftAsset(): ActorSequence {
    const move = COMBAT_MOVES.restoreLiftAsset;

    this.replaceAsset(move.restoreVariant);
    yield this.presentFrame(move.released);
    yield this.refresh();
  }

  protected *finishLiftReaction(): ActorSequence {
    yield this.presentFrame(COMBAT_MOVES.finishLiftReaction.released);
    yield this.refresh();
  }

  protected *heldComboReaction(): ActorSequence {
    const move = COMBAT_MOVES.heldComboReaction;

    for (;;) {
      this.react('always', () => this.linkedRecoveryReady(), {
        name: 'finishComboReaction',
        create: () => this.finishComboReaction(),
      });
      this.state.actionMode = ActionMode.Locked;
      this.face('attacker');
      this.hurt(move.healthCost);
      this.award(move.scoreAward);

      do {
        this.nudge(move.pullShift);
        this.alignLinkedAnchor(move.alignShift);
        yield this.presentFrame(move.pulled);
        this.nudge(move.pushShift);
        yield this.presentFrame(move.pushed);
      } while (this.repeat(move.cycles) || this.entityStaminaIsNonpositive().nonpositive);
    }
  }

  protected *finishComboReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Interruptible;
    yield this.refresh();
  }

  protected *airborneHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.airborneHitReaction;

    this.replaceAsset(move.airborneVariant);
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'restoreAssetAndRefresh',
      create: () => this.restoreAssetAndRefresh(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.crouch);
    yield this.presentFrame(move.liftOff);
    this.nudge(move.knockbackShift);
    yield this.presentFrame(move.apex);
    this.sound(move.hitCue);

    for (const frame of move.tumble) {
      yield this.presentFrame(frame);
    }

    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield this.presentFrame(move.landing);
    this.replaceAsset(move.restoreVariant);
    yield this.refresh();
  }

  protected *linkedHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.linkedHitReaction;

    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'groundAndRefresh',
      create: () => this.groundAndRefresh(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.struck);
    yield this.presentFrame(move.flinch);
    this.nudge(move.knockbackShift);
    yield this.presentFrame(move.drop);
    yield this.presentFrame(move.reeling);
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield* this.skidAway(move.skid);
    yield this.refresh();
  }

  protected *groundAndRefresh(): ActorSequence {
    yield this.presentFrame(COMBAT_MOVES.groundAndRefresh.grounded);
    yield this.refresh();
  }

  protected *threeFrameWalk(): ActorSequence {
    for (const frame of COMBAT_MOVES.threeFrameWalk.stride) {
      yield this.presentFrame(frame);
    }

    yield this.refresh();
  }

  protected *forwardHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.forwardHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.struck);
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield* this.playSteps(move.steps);
    yield this.refresh();
  }

  protected *stoppedHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.stoppedHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.struck);
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield* this.playSteps(move.steps);
    yield this.refresh();
  }

  protected *smallHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.smallHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield* this.skidAway(move.skid);
    yield this.refresh();
  }

  protected *heldStrikeReaction(): ActorSequence {
    const move = COMBAT_MOVES.heldStrikeReaction;

    this.react('always', () => this.linkedRecoveryReady(), {
      name: 'finishHeldStrikeReaction',
      create: () => this.finishHeldStrikeReaction(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.nudge(move.pullShift);
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.hit);
    this.nudge(move.swayShift);
    yield this.presentFrame(move.sway);
    this.face('forward');
    this.nudge(move.swayShift);
    yield this.presentFrame(move.lean);

    for (;;) {
      this.hurt(move.healthCost);
      this.award(move.scoreAward);

      do {
        this.face('backward');
        this.nudge(move.lungeShift);
        yield this.presentFrame(move.swayBack[0]);
        this.nudge(move.swayShift);
        yield this.presentFrame(move.swayBack[1]);
        this.face('forward');
        this.nudge(move.swayShift);
        yield this.presentFrame(move.swayBack[2]);
      } while (this.entityStaminaIsNonpositive().nonpositive);
    }
  }

  protected *finishHeldStrikeReaction(): ActorSequence {
    const move = COMBAT_MOVES.finishHeldStrikeReaction;

    this.face('linked');
    this.face('reverse');
    this.face('backward');
    this.hurt(move.healthCost);
    this.award(move.scoreAward);
    yield* this.skidAway(move.skid);
    yield this.refresh();
  }

  protected *transformedHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.transformedHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield this.presentFrame(move.flinch);
    this.alignLinkedAnchor(move.alignShift);
    yield this.presentFrame(move.crouch);
    this.nudge(move.riseShift);
    yield this.presentFrame(move.rise);

    if (this.replaceAsset(move.transformVariant)) {
      this.saveEntityInterruptedAssetVariant();
      this.nudge(move.launchShift);
      yield this.presentFrame(move.launch);

      if (this.currentRoleIsFatty()) {
        this.restoreMusicAfterSequenceTwenty();

        if (!this.replaceAsset(move.restoreVariant)) {
          yield this.presentFrame(move.landing);
          yield this.refresh();

          return;
        }

        this.setPlayerSideFromEntityProjectedX();

        for (const frame of move.fattyStruggle) {
          yield this.presentFrame(frame);
        }

        yield this.refresh();

        return;
      }

      if (this.replaceAsset(move.curledVariant)) {
        if (!this.assignCurrentAssetAction()) {
          this.nudge(move.curlShift);
        }

        this.react('always', () => this.linkedRecoveryIdle(), {
          name: 'leaveTransformedHit',
          create: () => this.leaveTransformedHit(),
        });
        this.nudge(move.launchShift);
        yield this.presentFrame(move.curlUp);

        // The curled victim spins until a reaction ends the move.
        for (;;) {
          this.hurt(move.healthCost);
          this.award(move.scoreAward);

          do {
            for (const frame of move.curlSpin) {
              yield this.presentFrame(frame);
            }
          } while (this.entityStaminaIsNonpositive().nonpositive);
        }
      }

      this.restoreEntityInterruptedAssetVariant();

      if (!this.replaceAsset(move.restoreVariant)) {
        yield this.remove();

        return;
      }
    }

    yield this.presentFrame(move.recover);
    yield this.refresh();
  }

  protected *leaveTransformedHit(): ActorSequence {
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'restoreTransformedAsset',
      create: () => this.restoreTransformedAsset(),
    });

    for (;;) {
      for (const frame of COMBAT_MOVES.leaveTransformedHit.spin) {
        yield this.presentFrame(frame);
      }
    }
  }

  protected *timedRemoval(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;

    cycle1: for (;;) {
      yield this.presentFrame(effectsContent.timedRemoval.frames[0]);

      if (this.repeat(effectsContent.timedRemoval.repeatCounts[0])) {
        continue cycle1;
      } else {
        yield this.remove();

        return;
      }
    }
  }

  protected *mafiosoWalk(): ActorSequence {
    for (const frame of MAFIOSO_MOVES.mafiosoWalk.stride) {
      yield this.presentFrame(frame);
    }
  }

  protected *mafiosoExit(): ActorSequence {
    cycle1: for (;;) {
      this.state.actionMode = ActionMode.Interruptible;
      this.face('left');
      this.stopReaction('interruptible');
      this.stopReaction('always');

      if (this.clearBoundaryModeAndCheckExitBand()) {
        yield this.remove();

        return;
      }

      yield* this.mafiosoWalk();
      continue cycle1;
    }
  }

  protected *fourFrameExit(): ActorSequence {
    cycle1: for (;;) {
      this.state.actionMode = ActionMode.Interruptible;
      this.face('left');
      this.stopReaction('interruptible');
      this.stopReaction('always');

      if (this.clearBoundaryModeAndCheckExitBand()) {
        yield this.remove();

        return;
      }

      yield* this.fourFrameWalk();
      continue cycle1;
    }
  }

  protected *fourFrameWalk(): ActorSequence {
    yield this.presentFrame(movementContent.fourFrameWalk.frames[0]);
    yield this.presentFrame(movementContent.fourFrameWalk.frames[1]);
    yield this.presentFrame(movementContent.fourFrameWalk.frames[2]);
    yield this.presentFrame(movementContent.fourFrameWalk.frames[3]);
  }

  protected *heldGuard(): ActorSequence {
    this.nudge(playerContent.heldGuard.shifts[0]);
    yield this.presentFrame(playerContent.heldGuard.frames[0]);
    this.nudge(playerContent.heldGuard.shifts[1]);

    cycle1: for (;;) {
      yield this.presentFrame(playerContent.heldGuard.frames[1]);

      if (this.commandUnchanged()) {
        continue cycle1;
      } else {
        yield this.refresh();

        return;
      }
    }
  }

  clearSceneBoundaryResponse(): void {
    this.game.renderer.sceneCallbackFlag = 0;
  }

  markSceneBoundaryResponse(): void {
    this.game.renderer.sceneCallbackFlag = 1;
  }

  useNormalBoundaryMode(): void {
    this.state.boundaryMode = 1;
  }

  useReactiveBoundaryMode(): void {
    this.state.boundaryMode = 2;
  }

  entityStaminaIsNonpositive(): {
    stamina: number;
    nonpositive: boolean;
  } {
    const stamina = this.state.health;

    return { stamina, nonpositive: stamina === 0 || Boolean(stamina & BYTE_HIGH_BIT) };
  }

  currentRoleIsFatty(): boolean {
    return this.state.role === EntityKind.Fatty;
  }

  restoreMusicAfterSequenceTwenty(): {
    restored: boolean;
    beforeTwenty: boolean;
  } {
    const old = this.game.audio.soundSequence;

    if (old === ACTOR_RULES.impactResponseFrames) {
      this.game.audio.soundSequence = SoundSequence.Music;
    }

    return {
      restored: old === ACTOR_RULES.impactResponseFrames,
      beforeTwenty: old < ACTOR_RULES.impactResponseFrames,
    };
  }

  saveEntityInterruptedAssetVariant(): void {
    this.state.retainedAssetVariant = this.state.previousAssetVariant & ACTOR_RULES.byteMask;
  }

  comparePlayerHorizontalDistanceWithStageMargin(): {
    distance: number;
    near: boolean;
    threshold: number;
  } {
    const threshold =
      (requiredAt(VARIANT_TIMERS, this.game.session.active.variant) +
        ACTOR_RULES.variantDistanceMargin) &
      BYTE_MASK;
    const distance = this.horizontalPlayerDistance();

    return { distance, near: distance < threshold, threshold };
  }

  compareEntityXWithWrapDependentLimit(): {
    below: boolean;
    equal: boolean;
  } {
    const x = this.state.x & ACTOR_RULES.byteMask;

    if (this.state.x >= ACTOR_RULES.worldHalf) {
      return { below: ACTOR_RULES.wrapExitLimit < x, equal: x === ACTOR_RULES.wrapExitLimit };
    }

    return { below: x < ACTOR_RULES.leftEntryLimit, equal: x === ACTOR_RULES.leftEntryLimit };
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *steppedHitReaction(): ActorSequence {
    const move = COMBAT_MOVES.steppedHitReaction;

    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield this.presentFrame(move.struck);
    yield* this.playSteps(move.steps);
    yield this.refresh();
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *finishThreeFrameWalk(): ActorSequence {
    yield this.presentFrame(COMBAT_MOVES.finishThreeFrameWalk.finish);
    yield this.refresh();
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *refreshNearPlayer(): ActorSequence {
    yield this.refresh();
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *oneFramePause(): ActorSequence {
    yield this.presentFrame(movementContent.oneFramePause.frames[0]);
    yield this.refresh();
  }
}
