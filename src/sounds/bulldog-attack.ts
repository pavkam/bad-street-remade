import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/bulldog-attack.json' with { type: 'json' };

/** The bulldog barks as it attacks. */
export const bulldogAttack = percussion(score as Patch, HIT);
