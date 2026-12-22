import type { UnitFactory } from '../unit.js';
import type { UnitContext } from '../index.js';
import type { UnitState } from '../state.js';
import { type Enemy, enemyUnit } from './enemy.js';
import { standardExit, timedRemoval } from './walks.js';
import { transformedHitReaction } from './reactions/transform.js';
import { heldComboReaction, heldLiftReaction } from './reactions/lift.js';
import { heldStrikeReaction } from './reactions/held-strike.js';
import {
  airborneHitReaction,
  dustedReaction,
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
import { type HoldState, isLinkedAttackInProgress } from '../hold.js';
import { Interruption, partnerOf } from '../state.js';
import { Facing } from '../facing.js';
import type { BehaviorFactory, UnitSequence } from '../unit-script.js';
import { keepInsideStreet, roamAndReturn } from '../movement.js';
import { beyondEntryLimit, WorldView } from '../../geometry.js';
import type { BlowPrice } from './index.js';

/** World units a body takes up at the right edge of the screen before all of it is in view. */
const BODY_ROOM_UNITS = 48;

/** World units added to a stage's enemy reach to decide whether the player is within marginal reach. */
const REACH_MARGIN_UNITS = 16;

/**
 * An enemy that fights: it walks up to the street's reach of the player, strikes, and answers every
 * blow of the player with a reaction of `reactions/`, at a price. Shorty and the biker are enemies that do not (they extend `Enemy`).
 */
export interface Fighter extends Enemy {
  reaction(behavior: BehaviorFactory, identity: string, policy?: ActionPolicy): ActionSelection;
  tooHeavyToLift(): boolean;
  isPlayerWithinStageReach(): boolean;
  isPlayerWithinMarginalReach(): boolean;
  isBeyondEntryLimit(): boolean;
  isInView(): boolean;
  payBlow(options: BlowPrice): void;
  roamAndReturn(): void;
  keepInsideStreet(): void;
  partnerActionActive(): boolean;
  whenHoldEnds(hold: {
    readonly ends: (state: HoldState) => boolean;
    readonly movedOn: (state: HoldState) => boolean;
    readonly finish: BehaviorFactory;
    readonly recover: BehaviorFactory;
  }): void;
}

/** Build the shared combat moves and reactions. */
function baseFighter(game: UnitContext, state: UnitState): Fighter {
  /** Whether it has had dirt in its eyes already. */
  let dusted = false;
  const actor = Object.assign(enemyUnit(game, state), {
    answerToImpact(impact: Impact): ActionSelection | undefined {
      if (actor.definition.attributes.unanswered.includes(impact)) {
        return undefined;
      }

      switch (impact) {
        case Impact.Knockdown:
          return actor.answerToTimeout();
        case Impact.Linked:
          return actor.reaction(() => linkedHitReaction(actor), 'impact:Linked', {
            facingOnRefresh: Facing.Left,
          });
        case Impact.Airborne:
          return actor.reaction(() => airborneHitReaction(actor), 'impact:Airborne', {
            facingOnRefresh: Facing.Left,
          });
        case Impact.Lift:
          return actor.reaction(() => heldLiftReaction(actor), 'impact:Lift', {
            facingOnRefresh: Facing.Left,
          });
        case Impact.Combination:
          return actor.reaction(() => heldComboReaction(actor), 'impact:Combination', {
            facingOnRefresh: Facing.Left,
          });
        case Impact.Light:
          return actor.reaction(() => smallHitReaction(actor), 'impact:Light');
        case Impact.Stagger:
          return actor.reaction(() => stoppedHitReaction(actor), 'impact:Stagger');
        case Impact.Knockback:
          return actor.reaction(() => linkedKnockback(actor), 'impact:Knockback');
        case Impact.Forward:
          return actor.reaction(() => forwardHitReaction(actor), 'impact:Forward');
        case Impact.Upper:
          return actor.reaction(() => upperHitReaction(actor), 'impact:Upper');
        case Impact.HeldStrike:
          return actor.reaction(() => heldStrikeReaction(actor), 'impact:HeldStrike');
        case Impact.Low:
          return actor.reaction(() => lowHitReaction(actor), 'impact:Low');
        case Impact.Transform:
          return actor.reaction(() => transformedHitReaction(actor), 'impact:Transform');
        // Only the cat deals it, and only the player has a face it wants.
        case Impact.Smother:
          return undefined;
        case Impact.Dust:
          // Fooled once: after the first handful he keeps an arm up, and more dirt does nothing.
          if (dusted) {
            return undefined;
          }

          return actor.reaction(() => actor.blinded(), 'impact:Dust');
      }
    },

    /** Dirt in the eyes, which works on each fighter once. */
    *blinded(): UnitSequence {
      dusted = true;
      yield* dustedReaction(actor);
    },

    /** A reaction to a blow or to dying: nothing interrupts it. */
    reaction(
      behavior: BehaviorFactory,
      identity: string,
      policy: ActionPolicy = {},
    ): ActionSelection {
      return actor.select(() => actor.unbroken(behavior), identity, policy);
    },

    /** The behavior, said to be broken by nothing from its first moment. */
    *unbroken(behavior: BehaviorFactory): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      yield* behavior();
    },

    /** What an enemy does when the street's timer runs out on it: walks off and leaves. */
    *whenTimedOut(): UnitSequence {
      yield* standardExit(actor);
    },

    /** What an enemy does when its stamina is gone: nothing interrupts it, and it is removed. */
    *whenDead(): UnitSequence {
      actor.setInterruption(Interruption.ByNothing);
      yield* timedRemoval(actor);
    },

    /** Whether a lift or a transformation is shaken off (`Attributes.tooHeavyToLift`). */
    tooHeavyToLift(): boolean {
      return actor.definition.attributes.tooHeavyToLift;
    },

    /** Whether the player is closer than the stage's reach (`enemyReach`, world units). */
    isPlayerWithinStageReach(): boolean {
      return actor.horizontalPlayerDistance() < actor.game.play.enemyReach;
    },

    /** Whether the player is closer than the stage's reach plus a margin. */
    isPlayerWithinMarginalReach(): boolean {
      const { enemyReach } = actor.game.play;
      const threshold = enemyReach + REACH_MARGIN_UNITS;

      return actor.horizontalPlayerDistance() < threshold;
    },

    /** Whether the fighter has cleared its entry margin. */
    isBeyondEntryLimit(): boolean {
      return beyondEntryLimit(actor.state.x);
    },

    isHeadOutOfReach(): boolean {
      return actor.definition.attributes.headOutOfReach;
    },

    /** Whether its whole body is on the screen, so that words over its head can be read. */
    isInView(): boolean {
      const sprite = actor.sprite();

      return (
        sprite !== undefined &&
        sprite.left >= WorldView.left &&
        sprite.left < WorldView.left + WorldView.width - BODY_ROOM_UNITS
      );
    },

    /** What a blow costs this unit in stamina, and what the player scores for it. */
    payBlow({ stamina, score }: BlowPrice): void {
      actor.loseStamina(stamina);
      actor.award(score);
    },

    /** Takes back the reaction installed for a phase. */

    /** It may go beyond the edges of the field, and comes back turned round. */
    roamAndReturn(): void {
      roamAndReturn(actor.state);
    },

    /** It is kept between the edges of the field. */
    keepInsideStreet(): void {
      keepInsideStreet(actor.state);
    },

    partnerActionActive(): boolean {
      const partner = partnerOf(actor.state);

      // A partner that has left the street can no longer let go. A bomb that went off leaves its hold marked
      // active, and a victim that is still waiting on it would lie there for good. The original freed the
      // place for the next arrival to reset, but this street gives no unit a place of its own.
      return partner.role !== undefined && isLinkedAttackInProgress(partner.holdState);
    },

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
      actor.react('always', {
        when: () => hold.ends(partnerOf(actor.state).holdState),
        play: () =>
          hold.movedOn(partnerOf(actor.state).holdState) ? hold.recover() : hold.finish(),
      });
    },
  });

  return actor;
}

/** Give a fighter its moves and require the shared reaction poses at registration. */
export function fighter(moves: (base: Fighter) => Fighter): UnitFactory {
  if (typeof moves !== 'function') {
    throw new TypeError('moves must be a function');
  }

  return Object.assign(
    (game: UnitContext, state: UnitState): Fighter => moves(baseFighter(game, state)),
    { fighter: true },
  );
}
