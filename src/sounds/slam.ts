import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/slam.json' with { type: 'json' };

/** A body slammed to the floor. */
export const slam = percussion(score as Patch, HIT);
