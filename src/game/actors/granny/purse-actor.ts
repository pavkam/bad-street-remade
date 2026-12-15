import type { ActionSelection } from '../action.js';
import { ProjectileActor } from '../props/projectile-actor.js';
import { moves } from '../props/projectile-moves.js';

/** The purse a granny throws: it flies straight until it hits the player or leaves the screen. */
export class GrannyPurseActor extends ProjectileActor {
  override initialBehavior(): ActionSelection {
    return this.flyFromStart(moves.travelingImpact);
  }
}
