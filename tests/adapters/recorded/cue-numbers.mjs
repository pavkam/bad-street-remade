// The numbers the recordings hold for sound cues (their selectors). The game's sounds are modules
// (src/sounds/) and carry their name; nothing in it orders or counts with them. The three cues nothing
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

/**
 * The selector a recording holds for a sound: a sound of the game, or none for silence. A build from before
 * the sounds were modules gives a cue's name, one from before the names the selector already.
 */
export function selectorOfCue(cue) {
  if (typeof cue === 'number') {
    return cue;
  }

  const name = typeof cue === 'object' ? cue.name : (cue ?? 'silence');
  const selector = RECORDED_CUES.indexOf(name);

  if (selector < 0) {
    throw new RangeError(`The recordings have no sound cue ${name}`);
  }

  return selector;
}

/** The strength of each sound by its selector, as the recordings list them; silence has the theme's. */
export function recordedPriorities(sounds) {
  return RECORDED_CUES.map((name, selector) => Math.max(0, sounds(selector)?.strength ?? 0));
}
