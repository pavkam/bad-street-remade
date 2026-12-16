import { streetById } from '../streets/street.js';
import { standardExit, timedRemoval } from './combat/locomotion.js';
import { SoundCueId } from '../audio/sound-cues.js';
import { transformedHitReaction } from './combat/transform.js';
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
import type { ShiftedFrame } from './shared/types.js';
import { wrapStep } from '../entities/coordinates.js';
import { PAGE_WIDTH, wrapPage } from '../world/projection.js';
import {
  type ActionPolicy,
  type ActionSelection,
  Impact,
  Interruption,
  isLinkedAttackInProgress,
  type LinkedState,
  sameIdentity,
} from './action.js';
import { type Entity, heldWidth, linkedOf } from '../entities/pool.js';
import type { Pose } from './sheets.js';
import { BoundaryMode, Facing } from '../entities/motion-rules.js';
import { SECOND_PAGE_ENTRY_LIMIT_UNITS, STREET_LEFT_EDGE } from '../world/playfield.js';
import {
  Actor,
  type ActorInteraction,
  type ActorSequence,
  type BehaviorFactory,
  isDepleted,
} from './actor.js';

/** World units added to a stage's enemy reach to decide whether the player is within marginal reach. */
const REACH_MARGIN_UNITS = 16;

/** Shared behavior for this actor family. */
export abstract class CombatantActor extends Actor {
  /** The blows an enemy of the family is not moved by: the switch below leaves them unanswered. */
  protected readonly unanswered: readonly Impact[] = [];

  override impactResponse(impact: Impact): ActionSelection | undefined {
    if (this.unanswered.includes(impact)) {
      return undefined;
    }

    switch (impact) {
      case Impact.Knockdown:
        return this.timeoutResponse();
      case Impact.Linked:
        return this.reaction(() => linkedHitReaction(this), 'impact:Linked', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Airborne:
        return this.reaction(() => airborneHitReaction(this), 'impact:Airborne', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Lift:
        return this.reaction(() => heldLiftReaction(this), 'impact:Lift', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Combination:
        return this.reaction(() => heldComboReaction(this), 'impact:Combination', {
          facingOnRefresh: Facing.Left,
        });
      case Impact.Light:
        return this.reaction(() => smallHitReaction(this), 'impact:Light');
      case Impact.Stagger:
        return this.reaction(() => stoppedHitReaction(this), 'impact:Stagger');
      case Impact.Knockback:
        return this.reaction(() => linkedKnockback(this), 'impact:Knockback');
      case Impact.Forward:
        return this.reaction(() => forwardHitReaction(this), 'impact:Forward');
      case Impact.Upper:
        return this.reaction(() => upperHitReaction(this), 'impact:Upper');
      case Impact.HeldStrike:
        return this.reaction(() => heldStrikeReaction(this), 'impact:HeldStrike');
      case Impact.Low:
        return this.reaction(() => lowHitReaction(this), 'impact:Low');
      case Impact.Transform:
        return this.reaction(() => transformedHitReaction(this), 'impact:Transform');
    }
  }

  /** A reaction to a blow or to dying: nothing interrupts it. */
  protected reaction(
    behavior: BehaviorFactory,
    identity: string,
    policy: ActionPolicy = {},
  ): ActionSelection {
    return this.select(() => this.unbroken(behavior), identity, policy);
  }

  /** The behavior, said to be broken by nothing from its first moment. */
  private *unbroken(behavior: BehaviorFactory): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* behavior();
  }

  /** What an enemy does when the street's timer runs out on it: walks off and leaves. */
  protected override *whenTimedOut(): ActorSequence {
    yield* standardExit(this);
  }

  /** What an enemy does when its stamina is gone: nothing interrupts it, and it is removed. */
  protected override *whenDead(): ActorSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* timedRemoval(this);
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

  /**
   * Ends the sound of a held strike, which plays on until the hold is over: the music comes back,
   * if the held strike's is the sound playing.
   */
  endHeldStrikeSound(): void {
    if (this.game.audio.playing === SoundCueId.HeldStrike) {
      this.game.audio.playMusic();
    }
  }

  /** Whether the player is closer than the stage's reach plus a margin. */
  isPlayerWithinMarginalReach(): boolean {
    const { enemyReach } = streetById(this.game.streets, this.game.session.active.streetId);
    const threshold = enemyReach + REACH_MARGIN_UNITS;

    return this.horizontalPlayerDistance() < threshold;
  }

  /**
   * Whether the actor has cleared its side limit. The world is two pages: on the left page (x
   * below 256) the actor must be left of the street's left edge; on the right page it must be more
   * than `SECOND_PAGE_ENTRY_LIMIT_UNITS` past the page start. Both tests are in world units of the
   * page (x within its page).
   */
  passesEntryLimit(): boolean {
    // An actor on the second page is measured from the page's start, not from the world's.
    const pageX = wrapPage(this.state.x);

    if (this.state.x >= PAGE_WIDTH) {
      return SECOND_PAGE_ENTRY_LIMIT_UNITS < pageX;
    }

    // On the first page the actor has cleared its side once it is left of the street's left edge.
    return pageX < STREET_LEFT_EDGE;
  }

  /** Lines the linked actor's anchor up with `pose`'s: the held and pushed victims use the player's. */
  alignLinkedAnchor(pose: Pose): void {
    if (this.state.blow.anchorShift === undefined) {
      return;
    }

    const linked = linkedOf(this.state);
    // A byte, see `Blow.strikerAnchorX`.
    const ownX = wrapPage(this.state.x);
    const correction =
      linked.seen.facing === Facing.Right
        ? this.state.blow.strikerAnchorX +
          this.state.blow.anchorShift -
          this.game.geometry.measureNearAnchor(this.state, pose) -
          ownX
        : this.state.blow.strikerAnchorX +
          this.noteLinkedWidth(linked) -
          this.state.blow.anchorShift -
          this.game.geometry.measureFarAnchor(this.state, pose) -
          ownX;

    // A byte, see `Blow.strikerAnchorX`: a correction past 127 turns into a step the other way.
    this.state.horizontalDelta = wrapStep(this.state.horizontalDelta + correction);
  }

  /** The linked actor's width: the one it holds, or the last it held when it has left. */
  private noteLinkedWidth(linked: Entity): number {
    if (linked.standing !== undefined) {
      this.linkedWidth = heldWidth(linked);
    }

    return this.linkedWidth;
  }

  /** Whether the player is closer than the stage's reach (`enemyReach`, world units). */
  isPlayerWithinStageReach(): boolean {
    return (
      this.horizontalPlayerDistance() <
      streetById(this.game.streets, this.game.session.active.streetId).enemyReach
    );
  }

  commandUnchanged(): boolean {
    return sameIdentity(
      this.readSelection(this.services.controls).identity,
      this.control.lastSelection?.identity,
    );
  }

  linkedActionActive(): boolean {
    return isLinkedAttackInProgress(linkedOf(this.state).linkedState);
  }

  /**
   * The reaction that ends a hold on this actor: it fires once the attacker's linked state satisfies
   * `ends`, and runs `recover` if the attacker has `movedOn` by then, `finish` if not. Every state that has
   * moved on also ends the hold (tests/linked-state.test.mjs), so the reaction fires in the update that
   * sees it and the response, which starts in that same update, asks the state itself.
   */
  whenHoldEnds(hold: {
    readonly ends: (state: LinkedState) => boolean;
    readonly movedOn: (state: LinkedState) => boolean;
    readonly finish: BehaviorFactory;
    readonly recover: BehaviorFactory;
  }): void {
    this.react('always', () => hold.ends(linkedOf(this.state).linkedState), {
      create: () =>
        hold.movedOn(linkedOf(this.state).linkedState) ? hold.recover() : hold.finish(),
    });
  }
}
