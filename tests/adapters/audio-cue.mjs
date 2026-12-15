import { readFileSync } from 'node:fs';
import { cueOfSelector, holdsNames } from './recorded/cue-numbers.mjs';

const UNREACHABLE = JSON.parse(
  readFileSync(new URL('../audio-cues/unreachable-cues/cues.json', import.meta.url), 'utf8'),
);

/**
 * Adds the three cues nothing requests (selectors 5, 13 and 19) to a build's priorities, which the
 * game's table leaves without them, so the recordings that play all 23 selectors can request them.
 * `soundCues` is the build's sound-cues module: a build with names keeps its priorities by name, one
 * from before them by selector.
 */
export function installUnreachableCues(soundCues) {
  for (const [name, { selector, priority }] of Object.entries(UNREACHABLE)) {
    if (soundCues.CUE_PRIORITIES_BY_SELECTOR === undefined) {
      soundCues.CUE_PRIORITIES[name] = priority;
    } else {
      soundCues.CUE_PRIORITIES_BY_SELECTOR[selector] = priority;
    }
  }
}

/** A cue as the build holds it, given its recorded selector: a name, or the number for a build before names. */
export function cueFor(audio, selector) {
  return holdsNames(audio) ? cueOfSelector(selector) : selector;
}

// Tests start a cue directly, whatever its priority, and read which cue the player has started; the
// game itself only asks (play, playMusic, playExtraLife), so these reach into the player's two fields.
// A build from before the player hid them (the archived checkouts the recordings also drive) keeps the
// two fields public under their old names.

/** Makes `cue` the one playing; `started` is the cue whose voices count as started (0 starts `cue` afresh). */
export function startCue(audio, cue, started) {
  const named = holdsNames(audio);
  const held = (selector) => (named ? cueOfSelector(selector) : selector);

  if ('soundSequence' in audio) {
    audio.soundSequence = held(cue);

    if (started !== undefined) {
      audio.initializedSoundSequence = held(started);
    }

    return;
  }

  audio.current = held(cue);

  if (started !== undefined) {
    audio.started = held(started);
  }
}

/** The cue whose voices have been started. */
export function startedCue(audio) {
  return 'started' in audio ? audio.started : audio.initializedSoundSequence;
}
