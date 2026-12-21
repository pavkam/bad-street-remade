import type { Patch } from '../audio/percussion.js';
import { percussion } from './effects/index.js';
import score from './effects/swing.json' with { type: 'json' };

/** A body or a leg swung through the air. */
export const swing = percussion(score as Patch);
