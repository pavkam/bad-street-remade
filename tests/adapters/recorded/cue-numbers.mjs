import * as shippedSounds from '../../../dist/sounds/index.js';
import { unusedOctaveSweep } from '../../audio-cues/unreachable-cues/unused-octave-sweep.mjs';
import { unusedRisingSlide } from '../../audio-cues/unreachable-cues/unused-rising-slide.mjs';
import { unusedSustainedFifth } from '../../audio-cues/unreachable-cues/unused-sustained-fifth.mjs';
import { CUE_PRIORITIES } from './cue-priorities.mjs';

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
  'forward-strike',
  'low-hit',
  'spinning-hit',
  'mafioso-middle-strike',
  'jump',
  'landing',
  'unused-octave-sweep',
  'lift-strike',
  'punch',
  'mafioso-outer-strike',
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

const NAMES = new Map();

/** Takes up the sounds a build exports, so that their names are known. */
export function nameSounds(exported) {
  for (const [name, sound] of Object.entries(exported)) {
    NAMES.set(
      sound,
      name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
    );
  }
}

nameSounds({ ...shippedSounds, unusedOctaveSweep, unusedRisingSlide, unusedSustainedFifth });

/** The recorded name of a sound; undefined for one the recordings do not have. */
export function nameOfSound(sound) {
  return NAMES.get(sound);
}

/** The priority the game gives a recorded sound; the music and silence have the lowest there is. */
export function priorityOf(sound) {
  return CUE_PRIORITIES[nameOfSound(sound)] ?? -Infinity;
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

/** The priority of each sound by its selector, as the recordings list them; silence and the music have 0. */
export function recordedPriorities() {
  return RECORDED_CUES.map((name) => CUE_PRIORITIES[name] ?? 0);
}
