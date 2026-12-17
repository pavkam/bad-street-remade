import type { Strike } from '../../combat/index.js';
import type { UnitFrame } from '../unit.js';

/** What a straight projectile does: its picture and speed each update, and what it hits. */
export interface ProjectileMove {
  readonly flight: UnitFrame;
  readonly hit: Strike;
}
