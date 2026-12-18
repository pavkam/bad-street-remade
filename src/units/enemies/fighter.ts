import { Enemy } from './enemy.js';
import { standardExit, timedRemoval } from './walks.js';
import { transformedHitReaction } from './reactions/transform.js';
import { heldComboReaction, heldLiftReaction } from './reactions/lift.js';
import { heldStrikeReaction } from './reactions/held-strike.js';
import {
  airborneHitReaction,
  forwardHitReaction,
  linkedHitReaction,
  linkedKnockback,
  lowHitReaction,
  smallHitReaction,
  stoppedHitReaction,
  upperHitReaction,
} from './reactions/knockback.js';
import type { ActionPolicy, ActionSelection } from '../action.js';
import { Impact } from '../impact.js';
import { type HoldState, isLinkedAttackInProgress } from '../../combat/hold.js';
import { Interruption, partnerOf } from '../state.js';
import { Facing } from '../facing.js';
import type { BehaviorFactory, UnitSequence } from '../unit-script.js';
import { keepInsideStreet, roamAndReturn } from '../screen-edge.js';
import { PAGE_WIDTH, wrapPage } from '../world.js';
import { SECOND_PAGE_ENTRY_LIMIT_UNITS, STREET_LEFT_EDGE } from '../../streets/landmarks.js';
import type { BlowPrice } from './index.js';
import type { ReactionPhase } from '../reactions.js';

/** World units added to a stage's enemy reach to decide whether the player is within marginal reach. */
const REACH_MARGIN_UNITS = 16;

/**
 * An enemy that fights: it walks up to the street's reach of the player, strikes, and answers every
 * blow of the player with a reaction of `reactions/`, at a price. The scalper and the motorcyclist are enemies that do not (they extend `Enemy`).
 */
export abstract class Fighter extends Enemy {
  override impactResponse(impact: Impact): ActionSelection | undefined {
    if (this.attributes.unanswered.includes(impact)) {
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
  private *unbroken(behavior: BehaviorFactory): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* behavior();
  }

  /** What an enemy does when the street's timer runs out on it: walks off and leaves. */
  protected override *whenTimedOut(): UnitSequence {
    yield* standardExit(this);
  }

  /** What an enemy does when its stamina is gone: nothing interrupts it, and it is removed. */
  protected override *whenDead(): UnitSequence {
    this.setInterruption(Interruption.ByNothing);
    yield* timedRemoval(this);
  }

  /** Whether a lift or a transformation is shaken off (`Attributes.tooHeavyToLift`). */
  get tooHeavyToLift(): boolean {
    return this.attributes.tooHeavyToLift;
  }

  /** Whether the player is closer than the stage's reach (`enemyReach`, world units). */
  isPlayerWithinStageReach(): boolean {
    return this.horizontalPlayerDistance() < this.game.play.street.enemyReach;
  }

  /** Whether the player is closer than the stage's reach plus a margin. */
  isPlayerWithinMarginalReach(): boolean {
    const { enemyReach } = this.game.play.street;
    const threshold = enemyReach + REACH_MARGIN_UNITS;

    return this.horizontalPlayerDistance() < threshold;
  }

  /**
   * Whether the unit has cleared its side limit. The world is two pages: on the left page (x
   * below 256) the unit must be left of the street's left edge; on the right page it must be more
   * than `SECOND_PAGE_ENTRY_LIMIT_UNITS` past the page start. Both tests are in world units of the
   * page (x within its page).
   */
  isBeyondEntryLimit(): boolean {
    // A unit on the second page is measured from the page's start, not from the world's.
    const pageX = wrapPage(this.state.x);

    if (this.state.x >= PAGE_WIDTH) {
      return SECOND_PAGE_ENTRY_LIMIT_UNITS < pageX;
    }

    // On the first page the unit has cleared its side once it is left of the street's left edge.
    return pageX < STREET_LEFT_EDGE;
  }

  /** What a blow costs this unit in stamina, and what the player scores for it. */
  payBlow({ stamina, score }: BlowPrice): void {
    this.loseStamina(stamina);
    this.award(score);
  }

  /** Takes back the reaction installed for a phase. */
  stopReaction(phase: ReactionPhase): void {
    this.reactions.remove(phase);
  }

  /** It may go beyond the edges of the field, and comes back turned round. */
  roamAndReturn(): void {
    roamAndReturn(this.state);
  }

  /** It is kept between the edges of the field. */
  keepInsideStreet(): void {
    keepInsideStreet(this.state);
  }

  partnerActionActive(): boolean {
    return isLinkedAttackInProgress(partnerOf(this.state).holdState);
  }

  /**
   * The reaction that ends a hold on this unit: it fires once the attacker's hold state satisfies
   * `ends`, and runs `recover` if the attacker has `movedOn` by then, `finish` if not. Every state that has
   * moved on also ends the hold (tests/linked-state.test.mjs), so the reaction fires in the update that
   * sees it and the response, which starts in that same update, asks the state itself.
   */
  whenHoldEnds(hold: {
    readonly ends: (state: HoldState) => boolean;
    readonly movedOn: (state: HoldState) => boolean;
    readonly finish: BehaviorFactory;
    readonly recover: BehaviorFactory;
  }): void {
    this.react('always', () => hold.ends(partnerOf(this.state).holdState), {
      create: () =>
        hold.movedOn(partnerOf(this.state).holdState) ? hold.recover() : hold.finish(),
    });
  }
}
