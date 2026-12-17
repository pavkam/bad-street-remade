import type { Hit } from '../../combat/index.js';
import type { UnitFrame } from '../shared/frames.js';

/** What a straight projectile does: its picture and speed each update, and what it hits. */
export interface ProjectileMove {
  readonly flight: UnitFrame;
  readonly hit: Hit;
}
