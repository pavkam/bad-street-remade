import * as shippedSounds from '../../../dist/sounds/index.js';
import { currentName } from './names.mjs';

// The numbers the recordings hold for sound cues (their selectors). The game's sounds have neither a number nor
// a name: here one is known by the name it is exported with (src/sounds/index.ts). The three cues nothing
// requests (5, 13 and 19) are test evidence only (tests/audio-cues/unreachable-cues/).

/** The name of each selector's cue, from 0 (silence). */
export const RECORDED_CUES = [
  'silence',
  'street-theme',
  'held-strike-finale',
  'bulldog-attack',
  'extra-life',
  'unused-rising-slide',
  'granny-turn',
  'headbutt',
  'low-hit',
  'spinning-hit',
  'thug-middle-strike',
  'jump',
  'landing',
  'unused-octave-sweep',
  'knee-drive',
  'punch',
  'thug-outer-strike',
  'knockback',
  'granny-projectile',
  'unused-sustained-fifth',
  'held-strike',
  'fuse-impact',
  'recovery',
  'knockdown',
];

/** The cues of the original's table that nothing requests. */
export const UNREACHABLE_CUES = RECORDED_CUES.filter((name) => name.startsWith('unused-'));

/** What the recordings call the sounds that have since been given a plainer name. */
const RECORDED_NAMES = {
  'player-hurt': 'spinning-hit',
  'motorcycle-engine': 'recovery',
  explosion: 'fuse-impact',
  'street-shake': 'impact',
  shove: 'knockback',
  'player-down': 'knockdown',
  'heavy-punch': 'low-hit',
  'overhead-toss': 'held-strike-finale',
  'fight-cloud': 'held-strike',
  'knife-thrust': 'thug-middle-strike',
  slash: 'thug-outer-strike',
  'purse-spin': 'granny-turn',
  'purse-throw': 'granny-projectile',
  'bulldog-bark': 'bulldog-attack',
};

const NAMES = new Map();

/** Takes up the sounds a build exports, so that their names are known. */
export function nameSounds(exported) {
  for (const [name, sound] of Object.entries(exported)) {
    const spelled = name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

    NAMES.set(sound, RECORDED_NAMES[spelled] ?? currentName(spelled));
  }
}

nameSounds(shippedSounds);

/** The recorded name of a sound; undefined for one the recordings do not have. */
export function nameOfSound(sound) {
  return NAMES.get(sound);
}

/**
 * The selector a recording holds for a sound: a sound of the game, or none for silence. A build from before
 * the sounds were modules gives a cue's name, one from before the names the selector already.
 */
export function selectorOfCue(cue) {
  if (typeof cue === 'number') {
    return cue;
  }

  const name = typeof cue === 'object' ? (nameOfSound(cue) ?? cue.name) : (cue ?? 'silence');
  const selector = RECORDED_CUES.indexOf(name);

  if (selector < 0) {
    throw new RangeError(`The recordings have no sound cue ${name}`);
  }

  return selector;
}
