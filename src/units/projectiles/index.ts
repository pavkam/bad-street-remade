import type { Strike } from '../../combat/index.js';
import type { GameSound } from '../../sounds/game-sound.js';
import type { UnitFrame } from '../unit.js';

/** What a straight projectile does: its picture and speed each update, what it hits and the sounds it makes. */
export interface ProjectileMove {
  readonly flight: UnitFrame;
  readonly hit: Strike;
  readonly hitSound?: GameSound;
  readonly expirySound?: GameSound;
}
