import type { Attributes } from './index.js';
import { requiredNamed } from '../../utils.js';
import { Actor } from '../actor.js';
import { PAGE_WIDTH, wrapPage } from '../world.js';
import { SECOND_PAGE_ENTRY_LIMIT_UNITS, STREET_LEFT_EDGE } from '../../streets/landmarks.js';

/** World units added to a stage's enemy reach to decide whether the player is within marginal reach. */
const REACH_MARGIN_UNITS = 16;

/** An enemy: what any of them asks about the player and the street before it chooses what to do. */
export abstract class Enemy extends Actor {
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
   * Whether the actor has cleared its side limit. The world is two pages: on the left page (x
   * below 256) the actor must be left of the street's left edge; on the right page it must be more
   * than `SECOND_PAGE_ENTRY_LIMIT_UNITS` past the page start. Both tests are in world units of the
   * page (x within its page).
   */
  isBeyondEntryLimit(): boolean {
    // An actor on the second page is measured from the page's start, not from the world's.
    const pageX = wrapPage(this.state.x);

    if (this.state.x >= PAGE_WIDTH) {
      return SECOND_PAGE_ENTRY_LIMIT_UNITS < pageX;
    }

    // On the first page the actor has cleared its side once it is left of the street's left edge.
    return pageX < STREET_LEFT_EDGE;
  }
}
