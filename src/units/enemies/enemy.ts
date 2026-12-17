import type { Attributes } from './index.js';
import { requiredNamed } from '../../utils.js';
import { Character } from '../character.js';
import type { ReactionPhase } from '../reactions.js';
import { UnitBeat } from '../unit-script.js';
import { SpawnBehavior } from '../action.js';
import type { BlowPrice } from '../../combat/index.js';
import { PAGE_WIDTH, wrapPage } from '../world.js';
import { SECOND_PAGE_ENTRY_LIMIT_UNITS, STREET_LEFT_EDGE } from '../../streets/landmarks.js';

/** World units added to a stage's enemy reach to decide whether the player is within marginal reach. */
const REACH_MARGIN_UNITS = 16;

/** Every decision asks for one draw of this many equally likely values (see `chance`). */
const CHANCE_DRAW_VALUES = 200;
/** A percent is this many of the draw's values: the draw has two for each percent. */
const DRAW_VALUES_PER_PERCENT = 2;

/**
 * An enemy: what any of them asks about the player and the street before it chooses what to do, the
 * odds it decides by, what a blow costs it, and the action it set aside and goes back to.
 */
export abstract class Enemy extends Character {
  /** What its kind is like: its declaration's attributes, the defaults filled in. */
  get attributes(): Attributes {
    const { role } = this.state;

    if (role === undefined) {
      throw new RangeError('A freed slot has no attributes');
    }

    return requiredNamed(this.game.roles, role).attributes;
  }

  /** How far the player is along the street, in world units. */
  horizontalPlayerDistance(): number {
    return Math.abs(this.state.seen.projectedX - this.game.slots.player.seen.projectedX);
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

  // ---- The verbs its moves use -------------------------------------------------------------------

  /**
   * True in `percent` rolls of a hundred, from one request for a draw. The draw has 200 values, as
   * the original's has (it compared the draw with a threshold of 200 less two for each percent), so
   * the odds come in half percents; 0 or less is never, 100 or more is always. A decision's odds
   * are written this way, never as a threshold on the draw.
   */
  chance(percent: number): boolean {
    return (
      this.game.randomInteger(CHANCE_DRAW_VALUES) >=
      CHANCE_DRAW_VALUES - percent * DRAW_VALUES_PER_PERCENT
    );
  }

  /** What a blow costs this unit in stamina, and what the player scores for it. */
  payBlow(price: BlowPrice): void {
    this.game.combat.pay(this, price);
  }

  /** Takes back the reaction installed for a phase. */
  stopReaction(phase: ReactionPhase): void {
    this.reactions.remove(phase);
  }

  /** Goes back to the action that was set aside and carries on where it left off. */
  resume(): UnitBeat {
    const setAside = this.script.takeSetAside();

    this.control.lastSelection =
      this.control.resumeSelection ?? this.initialBehavior(SpawnBehavior.Default);
    this.script.restore(setAside);
    this.removed = this.advance(this.services).removed;

    return UnitBeat.Pause;
  }
}
