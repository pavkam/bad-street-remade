import type { Patch } from '../audio/percussion.js';
import { HIT, percussion } from './effects/index.js';
import score from './effects/knee-drive.json' with { type: 'json' };

/** The player drives a knee into a held opponent. */
export const kneeDrive = percussion(score as Patch, HIT);
