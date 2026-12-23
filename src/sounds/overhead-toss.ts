import { cue, HIT } from './effects/cue.js';

/** The fight cloud's rattle runs on, tumbles and ends in one big hit: the player throws whom they held. */
export const overheadToss = cue('overhead-toss', HIT);
