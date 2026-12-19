import { SoundPriority } from '../../../dist/units/sound-priority.js';
import { placeOfRung } from './ladder-rungs.mjs';

/** The priority the game asks for each recorded cue with; the last three are the ones nothing requests. */
export const CUE_PRIORITIES = {
  'held-strike-finale': SoundPriority.finish,
  'bulldog-attack': SoundPriority.bark,
  'extra-life': SoundPriority.award,
  'granny-turn': SoundPriority.footfall,
  'forward-strike': SoundPriority.blow,
  'low-hit': SoundPriority.heavyHit,
  'spinning-hit': SoundPriority.heavyHit,
  'thug-middle-strike': SoundPriority.thugStrike,
  jump: SoundPriority.jump,
  landing: SoundPriority.footfall,
  'lift-strike': SoundPriority.lift,
  punch: SoundPriority.blow,
  'thug-outer-strike': SoundPriority.thugStrike,
  knockback: SoundPriority.blow,
  'granny-projectile': SoundPriority.award,
  'held-strike': SoundPriority.heldStrike,
  'fuse-impact': SoundPriority.blast,
  recovery: SoundPriority.blast,
  knockdown: SoundPriority.finish,
  'unused-rising-slide': placeOfRung(5),
  'unused-octave-sweep': placeOfRung(6),
  'unused-sustained-fifth': placeOfRung(0),
};
