import { SoundPriority } from '../../../dist/units/sound-priority.js';
import { placeOfRung } from './ladder-rungs.mjs';

/** The priority the game asks for each recorded cue with; the last three are the ones nothing requests. */
export const CUE_PRIORITIES = {
  'held-strike-finale': SoundPriority.finish,
  'bulldog-attack': SoundPriority.bark,
  'extra-life': SoundPriority.award,
  'granny-turn': SoundPriority.footfall,
  headbutt: SoundPriority.blow,
  'low-hit': SoundPriority.heavyHit,
  'spinning-hit': SoundPriority.heavyHit,
  'thug-middle-strike': SoundPriority.thugStrike,
  jump: SoundPriority.jump,
  landing: SoundPriority.footfall,
  'knee-drive': SoundPriority.kneeDrive,
  punch: SoundPriority.blow,
  'thug-outer-strike': SoundPriority.thugStrike,
  knockback: SoundPriority.blow,
  'granny-projectile': SoundPriority.award,
  'held-strike': SoundPriority.heldStrike,
  'fuse-impact': SoundPriority.blast,
  recovery: SoundPriority.blast,
  knockdown: SoundPriority.finish,
  // Percussion the original had no cue for.
  kick: SoundPriority.heavyHit,
  grab: SoundPriority.blow,
  swing: SoundPriority.blow,
  leap: SoundPriority.jump,
  slam: SoundPriority.heavyHit,
  'unused-rising-slide': placeOfRung(5),
  'unused-octave-sweep': placeOfRung(6),
  'unused-sustained-fifth': placeOfRung(0),
};
