import { effect } from './effects/index.js';
import score from './effects/granny-projectile.json' with { type: 'json' };

/** The granny throws her purse. */
export const grannyProjectile = effect(score, { ducksMusic: true });
