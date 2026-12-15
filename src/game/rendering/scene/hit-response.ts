import { GameParameters } from '../../parameters.js';

/**
 * The screen's answer to a blow: a request that shakes the frame once and, while it lasts, lets
 * the street's hit draws be sampled. Three things on screen ask for one: a hit on the player (a
 * blast or a break-free), the gorilla's blow as it lands, and a sprite leaving through the street
 * edge. The edge request is made once and then held, until a hit reaction's skid releases it.
 */
export class HitResponse {
  /**
   * Updates left of a requested response; undefined when none is requested. A new game starts
   * with one requested, as the original's counter started at zero.
   */
  updates: number | undefined = 0;
  /**
   * Whether the street-edge request is held: while it is, a sprite crossing the edge does not
   * shake the frame again. A hit reaction releases it when its skid begins and holds it again
   * before the skid stops; the session holds it at each stage and menu boundary.
   */
  streetEdgeHeld = false;

  /** Whether a response is requested. */
  get pending(): boolean {
    return this.updates !== undefined;
  }

  /** Request a response lasting this many updates. */
  request(updates: number): void {
    this.updates = updates;
  }

  /** A blast or a break-free turns the player: the frame shakes. */
  requestForHit(): void {
    this.request(GameParameters.hitResponse.hitUpdates);
  }

  /** The gorilla lands: a short response. */
  requestForGorillaBlow(): void {
    this.request(GameParameters.hitResponse.gorillaBlowUpdates);
  }

  /** A sprite crossed the street edge: shake the frame, unless the request is held. */
  requestForStreetEdge(): void {
    if (!this.streetEdgeHeld) {
      this.request(GameParameters.hitResponse.streetEdgeUpdates);
      this.streetEdgeHeld = true;
    }
  }

  holdStreetEdge(): void {
    this.streetEdgeHeld = true;
  }

  releaseStreetEdge(): void {
    this.streetEdgeHeld = false;
  }

  clear(): void {
    this.updates = undefined;
  }

  /** One update passes: a response with no updates left ends. */
  advance(): void {
    if (this.updates !== undefined) {
      this.updates = this.updates === 0 ? undefined : this.updates - 1;
    }
  }

  /** What a new session must not inherit. */
  reset(): void {
    this.updates = 0;
    this.streetEdgeHeld = false;
  }
}
