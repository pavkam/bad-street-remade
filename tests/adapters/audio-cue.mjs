import { readFileSync } from 'node:fs';
import { cueOfSelector, holdsNames } from './recorded/cue-numbers.mjs';

const UNREACHABLE = JSON.parse(
  readFileSync(new URL('../audio-cues/unreachable-cues/cues.json', import.meta.url), 'utf8'),
);

// The game's cues are ordered by place in one list (CUES_WEAKEST_FIRST); the original numbered them on a
// ladder whose rungs for the cues the game places are these, lowest first. The recorded priorities of the
// three unreachable cues (5, 6, 0) sit on that ladder, so they are placed between or with the same rungs.
const LADDER_RUNGS = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11, 12];

/** The place a recorded ladder rung has in the list: a rung between two places is a fraction above the lower. */
export function placeOfRung(rung) {
  const below = LADDER_RUNGS.filter((known) => known <= rung).length - 1;

  return below + (rung - LADDER_RUNGS[below]) * 0.25;
}

/**
 * Adds the three cues nothing requests (selectors 5, 13 and 19) to a build's priorities, which the
 * game's table leaves without them, so the recordings that play all 23 selectors can request them.
 * `soundCues` is the build's sound-cues module: a build with names keeps its priorities by name, one
 * from before them by selector.
 */
export function installUnreachableCues(soundCues) {
  for (const [name, { selector, priority }] of Object.entries(UNREACHABLE)) {
    if (soundCues.CUE_PRIORITIES_BY_SELECTOR === undefined) {
      soundCues.CUE_PRIORITIES[name] = placeOfRung(priority);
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
    // The original forced a fresh start by storing silence as the cue started.
    audio.restartPending = audio.started === held(0);
  }
}

/** The outer voice the speaker played last (a private part of the player), as the traces recorded it: 0 or 2. */
export function speakerVoice(audio) {
  return recordedVoice(audio.speakerVoiceCursor);
}

/** A voice as the pins recorded it: the arpeggio 0, the melody 2; none stays null. */
export function recordedVoice(voice) {
  const recorded = { arpeggio: 0, melody: 2 };

  return recorded[voice] ?? voice;
}

/** The cue whose voices have been started. */
export function startedCue(audio) {
  if (!('started' in audio)) {
    return audio.initializedSoundSequence;
  }

  return audio.restartPending ? 'silence' : audio.started;
}
