import type { ActionSelection } from '../action.js';
import { ProjectileActor } from './projectile-actor.js';
import { moves } from './projectile-moves.js';

/** The projectile with no visible picture. Nothing in the shipped game throws it; it flies like the purse. */
export class InvisibleProjectileActor extends ProjectileActor {
  override initialBehavior(): ActionSelection {
    return this.flyFromStart(moves.travelingImpact);
  }
}
