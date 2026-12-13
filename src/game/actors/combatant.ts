import { EntityKind } from '../entities/kinds.js';
import { ANIMATION_CONTENT as combatContent } from '../../data/actor-animations/combat.js';
import { ANIMATION_CONTENT as effectsContent } from '../../data/actor-animations/effects.js';
import { ANIMATION_CONTENT as mafiosoContent } from '../../data/actor-animations/mafioso.js';
import { ANIMATION_CONTENT as movementContent } from '../../data/actor-animations/movement.js';
import { ANIMATION_CONTENT as playerContent } from '../../data/actor-animations/player.js';
import { VARIANT_TIMERS } from '../../data/entity-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ActionMode, Facing, SoundSequence } from '../game-rules.js';
import { type ActionSelection, Impact } from './action.js';
import type { ActorSequence } from './actor.js';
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
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.select(this.airborneHitReaction.bind(this), 'impact:Airborne', {
          allowsLinkedFollowup: false,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(this.heldLiftReaction.bind(this), 'impact:Lift', {
          allowsLinkedFollowup: true,
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.select(this.heldComboReaction.bind(this), 'impact:Combination', {
          allowsLinkedFollowup: false,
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
    return this.select(this.timedRemoval.bind(this), 'death', { allowsLinkedFollowup: false });
  }

  protected *linkedKnockback(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.nudge(combatContent.linkedKnockback.shifts[0]);
    this.alignLinkedAnchor(combatContent.linkedKnockback.shifts[1]);
    yield this.presentFrame(combatContent.linkedKnockback.frames[0]);
    this.sound(combatContent.linkedKnockback.sounds[0]);
    this.nudge(combatContent.linkedKnockback.shifts[1]);
    yield this.presentFrame(combatContent.linkedKnockback.frames[1]);

    cycle1: for (;;) {
      yield this.presentFrame(combatContent.linkedKnockback.frames[2]);

      if (this.linkedActionActive()) {
        continue cycle1;
      } else {
        yield this.presentFrame(combatContent.linkedKnockback.frames[3]);
        yield this.refresh();

        return;
      }
    }
  }

  protected *lowHitReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.sound(combatContent.lowHitReaction.sounds[0]);
    yield this.presentFrame(combatContent.lowHitReaction.frames[0]);
    this.hurt(combatContent.lowHitReaction.healthCosts[0]);
    this.award(combatContent.lowHitReaction.scoreAwards[0]);
    yield this.presentFrame(combatContent.lowHitReaction.frames[1]);
    this.state.actionMode = ActionMode.Locked;
    this.useReactiveBoundaryMode();
    this.clearSceneBoundaryResponse();
    this.nudge(combatContent.lowHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.lowHitReaction.frames[2]);
    this.nudge(combatContent.lowHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.lowHitReaction.frames[3]);
    this.markSceneBoundaryResponse();
    this.nudge(combatContent.lowHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.lowHitReaction.frames[4]);
    this.useNormalBoundaryMode();
    yield this.presentFrame(combatContent.lowHitReaction.frames[5]);
    yield this.refresh();
  }

  protected *upperHitReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(combatContent.upperHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.upperHitReaction.frames[0]);
    this.hurt(combatContent.upperHitReaction.healthCosts[0]);
    this.award(combatContent.upperHitReaction.scoreAwards[0]);
    this.state.actionMode = ActionMode.Locked;
    this.useReactiveBoundaryMode();
    this.clearSceneBoundaryResponse();
    this.nudge(combatContent.upperHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.upperHitReaction.frames[1]);
    this.nudge(combatContent.upperHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.upperHitReaction.frames[2]);
    this.markSceneBoundaryResponse();
    this.nudge(combatContent.upperHitReaction.shifts[3]);
    yield this.presentFrame(combatContent.upperHitReaction.frames[3]);
    this.useNormalBoundaryMode();
    yield this.presentFrame(combatContent.upperHitReaction.frames[4]);
    yield this.refresh();
  }

  protected *heldLiftReaction(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'finishLiftReaction',
      create: () => this.finishLiftReaction(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(combatContent.heldLiftReaction.shifts[0]);
    yield this.presentFrame(combatContent.heldLiftReaction.frames[0]);
    phase1: {
      if (!this.replaceAsset(combatContent.heldLiftReaction.variants[0])) {
        break phase1;
      } else {
        this.react('always', () => !this.compareLinkedEntityCommand().matches, {
          name: 'restoreLiftAsset',
          create: () => this.restoreLiftAsset(),
        });
        this.nudge(combatContent.heldLiftReaction.shifts[1]);
        yield this.presentFrame(combatContent.heldLiftReaction.frames[1]);
        this.nudge(combatContent.heldLiftReaction.shifts[2]);
        yield this.presentFrame(combatContent.heldLiftReaction.frames[2]);
        yield this.presentFrame(combatContent.heldLiftReaction.frames[3]);
        this.nudge(combatContent.heldLiftReaction.shifts[3]);
        yield this.presentFrame(combatContent.heldLiftReaction.frames[4]);

        if (this.currentRoleIsFatty()) {
          this.restoreMusicAfterSequenceTwenty();

          if (!this.replaceAsset(combatContent.heldLiftReaction.variants[1])) {
            break phase1;
          } else {
            this.setPlayerSideFromEntityProjectedX();
            yield this.presentFrame(combatContent.heldLiftReaction.frames[5]);
            yield this.presentFrame(combatContent.heldLiftReaction.frames[6]);
            yield this.presentFrame(combatContent.heldLiftReaction.frames[7]);
            yield this.presentFrame(combatContent.heldLiftReaction.frames[8]);
            yield this.presentFrame(combatContent.heldLiftReaction.frames[9]);
            yield this.refresh();

            return;
          }
        } else {
          this.nudge(combatContent.heldLiftReaction.shifts[4]);
          yield this.presentFrame(combatContent.heldLiftReaction.frames[10]);
          this.stopReaction('always');
          this.hurt(combatContent.heldLiftReaction.healthCosts[0]);
          this.award(combatContent.heldLiftReaction.scoreAwards[0]);

          cycle2: for (;;) {
            yield this.presentFrame(combatContent.heldLiftReaction.frames[11]);

            if (this.repeat(combatContent.heldLiftReaction.repeatCounts[0])) {
              continue cycle2;
            } else {
              this.replaceAsset(combatContent.heldLiftReaction.variants[1]);
              break phase1;
            }
          }
        }
      }
    }

    yield this.presentFrame(combatContent.heldLiftReaction.frames[12]);
    yield this.refresh();
  }

  protected *restoreLiftAsset(): ActorSequence {
    this.replaceAsset(combatContent.restoreLiftAsset.variants[0]);
    yield this.presentFrame(combatContent.restoreLiftAsset.frames[0]);
    yield this.refresh();
  }

  protected *finishLiftReaction(): ActorSequence {
    yield this.presentFrame(combatContent.finishLiftReaction.frames[0]);
    yield this.refresh();
  }

  protected *heldComboReaction(): ActorSequence {
    cycle1: for (;;) {
      this.react('always', () => this.linkedRecoveryReady(), {
        name: 'finishComboReaction',
        create: () => this.finishComboReaction(),
      });
      this.state.actionMode = ActionMode.Locked;
      this.face('attacker');
      this.hurt(combatContent.heldComboReaction.healthCosts[0]);
      this.award(combatContent.heldComboReaction.scoreAwards[0]);

      cycle2: for (;;) {
        this.nudge(combatContent.heldComboReaction.shifts[0]);
        this.alignLinkedAnchor(combatContent.heldComboReaction.shifts[1]);
        yield this.presentFrame(combatContent.heldComboReaction.frames[0]);
        this.nudge(combatContent.heldComboReaction.shifts[2]);
        yield this.presentFrame(combatContent.heldComboReaction.frames[1]);

        if (this.repeat(combatContent.heldComboReaction.repeatCounts[0])) {
          continue cycle2;
        } else if (this.entityStaminaIsNonpositive().nonpositive) {
          continue cycle2;
        } else {
          continue cycle1;
        }
      }
    }
  }

  protected *finishComboReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Interruptible;
    yield this.refresh();
  }

  protected *airborneHitReaction(): ActorSequence {
    this.replaceAsset(combatContent.airborneHitReaction.variants[0]);
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'restoreAssetAndRefresh',
      create: () => this.restoreAssetAndRefresh(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(combatContent.airborneHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[0]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[1]);
    this.nudge(combatContent.airborneHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[2]);
    this.sound(combatContent.airborneHitReaction.sounds[0]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[3]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[4]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[5]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[6]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[7]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[8]);
    this.hurt(combatContent.airborneHitReaction.healthCosts[0]);
    this.award(combatContent.airborneHitReaction.scoreAwards[0]);
    yield this.presentFrame(combatContent.airborneHitReaction.frames[9]);
    this.replaceAsset(combatContent.airborneHitReaction.variants[1]);
    yield this.refresh();
  }

  protected *linkedHitReaction(): ActorSequence {
    this.react('always', () => !this.compareLinkedEntityCommand().matches, {
      name: 'groundAndRefresh',
      create: () => this.groundAndRefresh(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(combatContent.linkedHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[0]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[1]);
    this.nudge(combatContent.linkedHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[2]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[3]);
    this.hurt(combatContent.linkedHitReaction.healthCosts[0]);
    this.award(combatContent.linkedHitReaction.scoreAwards[0]);
    this.state.actionMode = ActionMode.Locked;
    this.useReactiveBoundaryMode();
    this.clearSceneBoundaryResponse();
    this.nudge(combatContent.linkedHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[4]);
    this.nudge(combatContent.linkedHitReaction.shifts[3]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[5]);
    this.markSceneBoundaryResponse();
    this.nudge(combatContent.linkedHitReaction.shifts[4]);
    yield this.presentFrame(combatContent.linkedHitReaction.frames[6]);
    this.useNormalBoundaryMode();
    yield this.presentFrame(combatContent.linkedHitReaction.frames[7]);
    yield this.refresh();
  }

  protected *groundAndRefresh(): ActorSequence {
    yield this.presentFrame(combatContent.groundAndRefresh.frames[0]);
    yield this.refresh();
  }

  protected *threeFrameWalk(): ActorSequence {
    yield this.presentFrame(combatContent.threeFrameWalk.frames[0]);
    yield this.presentFrame(combatContent.threeFrameWalk.frames[1]);
    yield this.presentFrame(combatContent.threeFrameWalk.frames[2]);
    yield this.refresh();
  }

  protected *forwardHitReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(combatContent.forwardHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.forwardHitReaction.frames[0]);
    this.hurt(combatContent.forwardHitReaction.healthCosts[0]);
    this.award(combatContent.forwardHitReaction.scoreAwards[0]);
    this.nudge(combatContent.forwardHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.forwardHitReaction.frames[1]);
    this.nudge(combatContent.forwardHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.forwardHitReaction.frames[2]);
    this.nudge(combatContent.forwardHitReaction.shifts[3]);
    yield this.presentFrame(combatContent.forwardHitReaction.frames[3]);
    this.nudge(combatContent.forwardHitReaction.shifts[4]);
    yield this.presentFrame(combatContent.forwardHitReaction.frames[4]);
    this.nudge(combatContent.forwardHitReaction.shifts[5]);
    yield this.presentFrame(combatContent.forwardHitReaction.frames[5]);
    yield this.refresh();
  }

  protected *stoppedHitReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.alignLinkedAnchor(combatContent.stoppedHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.stoppedHitReaction.frames[0]);
    this.hurt(combatContent.stoppedHitReaction.healthCosts[0]);
    this.award(combatContent.stoppedHitReaction.scoreAwards[0]);
    this.nudge(combatContent.stoppedHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.stoppedHitReaction.frames[1]);
    this.nudge(combatContent.stoppedHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.stoppedHitReaction.frames[2]);
    this.nudge(combatContent.stoppedHitReaction.shifts[3]);
    yield this.presentFrame(combatContent.stoppedHitReaction.frames[3]);
    yield this.refresh();
  }

  protected *smallHitReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.hurt(combatContent.smallHitReaction.healthCosts[0]);
    this.award(combatContent.smallHitReaction.scoreAwards[0]);
    this.state.actionMode = ActionMode.Locked;
    this.useReactiveBoundaryMode();
    this.clearSceneBoundaryResponse();
    this.nudge(combatContent.smallHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.smallHitReaction.frames[0]);
    this.nudge(combatContent.smallHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.smallHitReaction.frames[1]);
    this.markSceneBoundaryResponse();
    this.nudge(combatContent.smallHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.smallHitReaction.frames[2]);
    this.useNormalBoundaryMode();
    yield this.presentFrame(combatContent.smallHitReaction.frames[3]);
    yield this.refresh();
  }

  protected *heldStrikeReaction(): ActorSequence {
    this.react('always', () => this.linkedRecoveryReady(), {
      name: 'finishHeldStrikeReaction',
      create: () => this.finishHeldStrikeReaction(),
    });
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    this.nudge(combatContent.heldStrikeReaction.shifts[0]);
    this.alignLinkedAnchor(combatContent.heldStrikeReaction.shifts[1]);
    yield this.presentFrame(combatContent.heldStrikeReaction.frames[0]);
    this.nudge(combatContent.heldStrikeReaction.shifts[2]);
    yield this.presentFrame(combatContent.heldStrikeReaction.frames[1]);
    this.face('forward');
    this.nudge(combatContent.heldStrikeReaction.shifts[2]);
    yield this.presentFrame(combatContent.heldStrikeReaction.frames[2]);

    cycle1: for (;;) {
      this.hurt(combatContent.heldStrikeReaction.healthCosts[0]);
      this.award(combatContent.heldStrikeReaction.scoreAwards[0]);

      cycle2: for (;;) {
        this.face('backward');
        this.nudge(combatContent.heldStrikeReaction.shifts[3]);
        yield this.presentFrame(combatContent.heldStrikeReaction.frames[3]);
        this.nudge(combatContent.heldStrikeReaction.shifts[2]);
        yield this.presentFrame(combatContent.heldStrikeReaction.frames[4]);
        this.face('forward');
        this.nudge(combatContent.heldStrikeReaction.shifts[2]);
        yield this.presentFrame(combatContent.heldStrikeReaction.frames[5]);

        if (this.entityStaminaIsNonpositive().nonpositive) {
          continue cycle2;
        } else {
          continue cycle1;
        }
      }
    }
  }

  protected *finishHeldStrikeReaction(): ActorSequence {
    this.face('linked');
    this.face('reverse');
    this.face('backward');
    this.hurt(combatContent.finishHeldStrikeReaction.healthCosts[0]);
    this.award(combatContent.finishHeldStrikeReaction.scoreAwards[0]);
    this.state.actionMode = ActionMode.Locked;
    this.useReactiveBoundaryMode();
    this.clearSceneBoundaryResponse();
    this.nudge(combatContent.finishHeldStrikeReaction.shifts[0]);
    yield this.presentFrame(combatContent.finishHeldStrikeReaction.frames[0]);
    this.nudge(combatContent.finishHeldStrikeReaction.shifts[1]);
    yield this.presentFrame(combatContent.finishHeldStrikeReaction.frames[1]);
    this.markSceneBoundaryResponse();
    this.nudge(combatContent.finishHeldStrikeReaction.shifts[2]);
    yield this.presentFrame(combatContent.finishHeldStrikeReaction.frames[2]);
    this.useNormalBoundaryMode();
    yield this.presentFrame(combatContent.finishHeldStrikeReaction.frames[3]);
    yield this.refresh();
  }

  protected *transformedHitReaction(): ActorSequence {
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield this.presentFrame(combatContent.transformedHitReaction.frames[0]);
    this.alignLinkedAnchor(combatContent.transformedHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.transformedHitReaction.frames[1]);
    this.nudge(combatContent.transformedHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.transformedHitReaction.frames[2]);
    phase1: {
      if (!this.replaceAsset(combatContent.transformedHitReaction.variants[0])) {
        break phase1;
      } else {
        this.saveEntityInterruptedAssetVariant();
        this.nudge(combatContent.transformedHitReaction.shifts[2]);
        yield this.presentFrame(combatContent.transformedHitReaction.frames[3]);

        if (this.currentRoleIsFatty()) {
          this.restoreMusicAfterSequenceTwenty();

          if (!this.replaceAsset(combatContent.transformedHitReaction.variants[1])) {
            yield this.presentFrame(combatContent.transformedHitReaction.frames[4]);
            yield this.refresh();

            return;
          }

          this.setPlayerSideFromEntityProjectedX();
          yield this.presentFrame(combatContent.transformedHitReaction.frames[5]);
          yield this.presentFrame(combatContent.transformedHitReaction.frames[6]);
          yield this.presentFrame(combatContent.transformedHitReaction.frames[7]);
          yield this.presentFrame(combatContent.transformedHitReaction.frames[8]);
          yield this.presentFrame(combatContent.transformedHitReaction.frames[9]);
          yield this.refresh();

          return;
        }

        if (!this.replaceAsset(combatContent.transformedHitReaction.variants[2])) {
          this.restoreEntityInterruptedAssetVariant();

          if (!this.replaceAsset(combatContent.transformedHitReaction.variants[1])) {
            yield this.remove();

            return;
          }

          break phase1;
        } else {
          phase2: {
            if (this.assignCurrentAssetAction()) {
              break phase2;
            } else {
              this.nudge(combatContent.transformedHitReaction.shifts[3]);
              break phase2;
            }
          }

          this.react('always', () => this.linkedRecoveryIdle(), {
            name: 'leaveTransformedHit',
            create: () => this.leaveTransformedHit(),
          });
          this.nudge(combatContent.transformedHitReaction.shifts[2]);
          yield this.presentFrame(combatContent.transformedHitReaction.frames[10]);

          cycle3: for (;;) {
            this.hurt(combatContent.transformedHitReaction.healthCosts[0]);
            this.award(combatContent.transformedHitReaction.scoreAwards[0]);

            cycle4: for (;;) {
              yield this.presentFrame(combatContent.transformedHitReaction.frames[11]);
              yield this.presentFrame(combatContent.transformedHitReaction.frames[12]);
              yield this.presentFrame(combatContent.transformedHitReaction.frames[13]);
              yield this.presentFrame(combatContent.transformedHitReaction.frames[14]);

              if (this.entityStaminaIsNonpositive().nonpositive) {
                continue cycle4;
              } else {
                continue cycle3;
              }
            }
          }
        }
      }
    }

    yield this.presentFrame(combatContent.transformedHitReaction.frames[15]);
    yield this.refresh();
  }

  protected *leaveTransformedHit(): ActorSequence {
    this.react('always', () => this.clearBoundaryModeAndCheckExitBand(), {
      name: 'restoreTransformedAsset',
      create: () => this.restoreTransformedAsset(),
    });

    cycle1: for (;;) {
      yield this.presentFrame(combatContent.leaveTransformedHit.frames[0]);
      yield this.presentFrame(combatContent.leaveTransformedHit.frames[1]);
      yield this.presentFrame(combatContent.leaveTransformedHit.frames[2]);
      yield this.presentFrame(combatContent.leaveTransformedHit.frames[3]);
      continue cycle1;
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
    yield this.presentFrame(mafiosoContent.mafiosoWalk.frames[0]);
    yield this.presentFrame(mafiosoContent.mafiosoWalk.frames[1]);
    yield this.presentFrame(mafiosoContent.mafiosoWalk.frames[2]);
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

    this.game.renderer.workspace.tileCursor =
      (this.game.renderer.workspace.tileCursor & ACTOR_RULES.workspaceHighMask) |
      (threshold & ACTOR_RULES.byteMask);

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
    this.state.actionMode = ActionMode.Locked;
    this.face('attacker');
    yield this.presentFrame(combatContent.steppedHitReaction.frames[0]);
    this.nudge(combatContent.steppedHitReaction.shifts[0]);
    yield this.presentFrame(combatContent.steppedHitReaction.frames[1]);
    this.nudge(combatContent.steppedHitReaction.shifts[1]);
    yield this.presentFrame(combatContent.steppedHitReaction.frames[2]);
    this.nudge(combatContent.steppedHitReaction.shifts[2]);
    yield this.presentFrame(combatContent.steppedHitReaction.frames[3]);
    this.nudge(combatContent.steppedHitReaction.shifts[3]);
    yield this.presentFrame(combatContent.steppedHitReaction.frames[4]);
    yield this.refresh();
  }

  /** Recovered interior entry; retained for original-program correspondence. */
  protected *finishThreeFrameWalk(): ActorSequence {
    yield this.presentFrame(combatContent.finishThreeFrameWalk.frames[0]);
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
