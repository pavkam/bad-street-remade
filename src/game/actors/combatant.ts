import { heldGuard, standardExit, timedRemoval } from './combat/locomotion.js';
import { restoreTransformedAsset, transformedHitReaction } from './combat/transform.js';
import { heldComboReaction, heldLiftReaction } from './combat/lift.js';
import { heldStrikeReaction } from './combat/held-strike.js';
import {
  airborneHitReaction,
  forwardHitReaction,
  linkedHitReaction,
  linkedKnockback,
  lowHitReaction,
  smallHitReaction,
  stoppedHitReaction,
  upperHitReaction,
} from './combat/knockback.js';
import { EntityKind } from '../entities/kinds.js';
import type { ShiftedFrame } from './shared/types.js';
import { wrapPixels, wrapStep } from '../entities/coordinates.js';
import { PAGE_WIDTH, sceneCoordinate, toPixels, toWorldUnits } from '../world/projection.js';
import {
  type ActionSelection,
  canRecoverFromLinkedAttack,
  Impact,
  isLinkedAttackInProgress,
  isLinkedAttackOver,
  LinkedState,
  sameIdentity,
} from './action.js';
import { heldArtwork } from '../entities/pool.js';
import type { Pose } from './sheets.js';
import { BoundaryMode, Facing } from '../entities/motion-rules.js';
import { SoundSequence } from '../audio/sound-cues.js';
import { Actor, type ActorInteraction, type ActorSequence, isDepleted } from './actor.js';

/** The sound sequence number an impact response plays; music resumes after it. */
const IMPACT_SOUND_SEQUENCE = 20;
/** Pixels added to a stage's enemy reach to decide whether the player is within marginal reach. */
const REACH_MARGIN = 8;
/** On the second page the actor has cleared its side once it is more than this many pixels in. */
const SECOND_PAGE_ENTRY_LIMIT = 37;
/** On the first page the actor has cleared its side once it is left of this pixel. */
const FIRST_PAGE_ENTRY_LIMIT = 24;

/** Shared behavior for this actor family. */
export abstract class CombatantActor extends Actor {
  override impactResponse(impact: Impact): ActionSelection {
    switch (impact) {
      case Impact.Knockdown:
        return this.timeoutResponse();
      case Impact.Linked:
        return this.select(() => linkedHitReaction(this), 'impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.select(() => airborneHitReaction(this), 'impact:Airborne', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.select(() => heldLiftReaction(this), 'impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.select(() => heldComboReaction(this), 'impact:Combination', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Light:
        return this.select(() => smallHitReaction(this), 'impact:Light');
      case Impact.Stagger:
        return this.select(() => stoppedHitReaction(this), 'impact:Stagger');
      case Impact.Knockback:
        return this.select(() => linkedKnockback(this), 'impact:Knockback');
      case Impact.Forward:
        return this.select(() => forwardHitReaction(this), 'impact:Forward');
      case Impact.Upper:
        return this.select(() => upperHitReaction(this), 'impact:Upper');
      case Impact.HeldStrike:
        return this.select(() => heldStrikeReaction(this), 'impact:HeldStrike');
      case Impact.Low:
        return this.select(() => lowHitReaction(this), 'impact:Low');
      case Impact.Guard:
        return this.select(() => heldGuard(this), 'impact:Guard');
      case Impact.Transform:
        return this.select(() => transformedHitReaction(this), 'impact:Transform');
    }
  }

  /** What an enemy does when the street's timer runs out on it: walks off to the left and leaves. */
  override timeoutResponse(): ActionSelection {
    return this.select(() => standardExit(this), 'timeout', { facingOnRefresh: Facing.Left });
  }

  override deathResponse(): ActionSelection {
    return this.select(() => timedRemoval(this), 'death');
  }

  /** Shows each step's pose after its shift, striking with `hit` after every pose when given. */
  *playSteps(steps: readonly ShiftedFrame[], hit?: ActorInteraction): ActorSequence {
    for (const step of steps) {
      if (step.shiftBefore !== undefined) {
        this.nudge(step.shiftBefore);
      }

      yield this.presentFrame(step.frame);

      if (hit !== undefined) {
        this.strike(hit);
      }
    }
  }

  useNormalBoundaryMode(): void {
    this.state.boundaryMode = BoundaryMode.Offscreen;
  }

  useReactiveBoundaryMode(): void {
    this.state.boundaryMode = BoundaryMode.EdgeBound;
  }

  /** Whether the actor's stamina has run out (see isDepleted). */
  isStaminaDepleted(): boolean {
    return isDepleted(this.state.health);
  }

  currentRoleIsFatty(): boolean {
    return this.state.role === EntityKind.Fatty;
  }

  /** Ends the impact-response sound sequence by returning to the music, if it is the one playing. */
  restoreMusicAfterImpactSound(): void {
    if (this.game.audio.soundSequence === IMPACT_SOUND_SEQUENCE) {
      this.game.audio.soundSequence = SoundSequence.Music;
    }
  }

  /**
   * Whether the player is closer than the stage's reach plus a margin of 8 pixels. The reach is the
   * stage's `enemyReach` (world units) and the sum is held in a byte of pixels, so it is taken in
   * pixels and brought back.
   */
  isPlayerWithinMarginalReach(): boolean {
    const { enemyReach } = this.game.streets.definition(this.game.session.active.streetId);
    const threshold = toWorldUnits(wrapPixels(toPixels(enemyReach) + REACH_MARGIN));

    return this.horizontalPlayerDistance() < threshold;
  }

  /**
   * Whether the actor has cleared its side limit. The world is two pages: on the left page (x
   * below 256) the actor must be left of x = 24; on the right page it must be more than 37 pixels
   * past the page start. Both tests are in pixels of the page (x wrapped to a byte).
   */
  passesEntryLimit(): boolean {
    const pageX = wrapPixels(this.state.x);

    if (this.state.x >= PAGE_WIDTH) {
      return SECOND_PAGE_ENTRY_LIMIT < pageX;
    }

    return pageX < FIRST_PAGE_ENTRY_LIMIT;
  }

  /** Lines the linked actor's anchor up with `pose`'s: the held and pushed victims use the player's. */
  alignLinkedAnchor(pose: Pose): void {
    if (this.state.linkedAnchorDelta === null) {
      return;
    }

    const linked = this.state.linked;
    const ownX = sceneCoordinate(this.state.x);
    const correction =
      linked.geometryFacing === Facing.Right
        ? this.state.linkedAnchorX +
          this.state.linkedAnchorDelta -
          this.game.geometry.measureNearAnchor(this.slot, pose) -
          ownX
        : this.state.linkedAnchorX +
          heldArtwork(linked).linkedAnchorWidth -
          this.state.linkedAnchorDelta -
          this.game.geometry.measureFarAnchor(this.slot, pose) -
          ownX;

    this.state.horizontalDelta = wrapStep(this.state.horizontalDelta + correction);
  }

  /** Whether the player is closer than the stage's reach (`enemyReach`, world units). */
  isPlayerWithinStageReach(): boolean {
    return (
      this.horizontalPlayerDistance() <
      this.game.streets.definition(this.game.session.active.streetId).enemyReach
    );
  }

  commandUnchanged(): boolean {
    return sameIdentity(
      this.readSelection(this.services.controls).identity,
      this.control.lastSelection?.identity,
    );
  }

  linkedActionActive(): boolean {
    return isLinkedAttackInProgress(this.state.linked.linkedState);
  }

  linkedRecoveryReady(): boolean {
    const linked = this.state.linked.linkedState;
    const ready = linked === LinkedState.Idle || linked === LinkedState.Active;
    const reaction = this.reactions.always;

    if (ready && reaction) {
      reaction.respond = {
        create: () => this.refreshSelection(),
      };
    }

    return canRecoverFromLinkedAttack(linked);
  }

  private *refreshSelection(): ActorSequence {
    yield this.refresh();
  }

  linkedRecoveryIdle(): boolean {
    const linked = this.state.linked.linkedState;
    const reaction = this.reactions.always;

    if (linked === LinkedState.Idle && reaction) {
      reaction.respond = {
        create: () => restoreTransformedAsset(this),
      };
    }

    return isLinkedAttackOver(linked);
  }
}
