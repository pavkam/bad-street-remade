import type { Shake } from '../units/index.js';

/**
 * Whether the next frame shakes. Three things on screen ask for a
 * shake: a hit on the player (a blast or a break-free), the gorilla's blow as it lands, and a sprite
 * leaving through the street edge. The next frame shakes once however many ask before it. The edge
 * request is made once and then held, until a hit reaction's skid releases it.
 */
export class StreetShake implements Shake {
  /** Whether the next frame shakes. */
  shakeRequested = false;
  /**
   * Whether the street-edge request is held: while it is, a sprite crossing the edge does not
   * shake the frame again. A hit reaction releases it when its skid begins and holds it again
   * before the skid stops; the session holds it at each stage and menu boundary.
   */
  streetEdgeHeld = false;

  /** The next frame shakes (a blast, a break-free, the gorilla's blow). */
  requestShake(): void {
    this.shakeRequested = true;
  }

  /** A sprite crossed the street edge: the next frame shakes, unless the request is held. */
  requestShakeAtStreetEdge(): void {
    if (!this.streetEdgeHeld) {
      this.shakeRequested = true;
      this.streetEdgeHeld = true;
    }
  }

  holdStreetEdge(): void {
    this.streetEdgeHeld = true;
  }

  releaseStreetEdge(): void {
    this.streetEdgeHeld = false;
  }

  /** The frame takes the request: whether it shakes. A request is answered once. */
  takeShake(): boolean {
    const requested = this.shakeRequested;

    this.shakeRequested = false;

    return requested;
  }

  /** Drop a request that has not shaken yet. */
  clear(): void {
    this.shakeRequested = false;
  }
}
