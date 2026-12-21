import { effect } from './effects/index.js';
import score from './effects/extra-life.json' with { type: 'json' };

/** The player earns a life, or collects a heart. */
export const extraLife = effect(score, { ducksMusic: true });
