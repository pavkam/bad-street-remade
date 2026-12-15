import { readFileSync } from 'node:fs';

const UNREACHABLE = JSON.parse(
  readFileSync(new URL('../audio-cues/unreachable-cues/cues.json', import.meta.url), 'utf8'),
);

/**
 * Adds the three cues nothing requests (selectors 5, 13 and 19) to a build's priority table, which
 * the game's table leaves without them, so the recordings that play all 23 selectors can request them.
 */
export function installUnreachableCues(priorities) {
  for (const { selector, priority } of Object.values(UNREACHABLE)) {
    priorities[selector] = priority;
  }
}

// Tests start a cue directly, whatever its priority, and read which cue the player has started; the
// game itself only asks (play, playMusic, playExtraLife), so these reach into the player's two fields.
// A build from before the player hid them (the archived checkouts the recordings also drive) keeps the
// two fields public under their old names.

/** Makes `cue` the one playing; `started` is the cue whose voices count as started (0 starts `cue` afresh). */
export function startCue(audio, cue, started) {
  if ('soundSequence' in audio) {
    audio.soundSequence = cue;

    if (started !== undefined) {
      audio.initializedSoundSequence = started;
    }

    return;
  }

  audio.current = cue;

  if (started !== undefined) {
    audio.started = started;
  }
}

/** The cue whose voices have been started. */
export function startedCue(audio) {
  return 'started' in audio ? audio.started : audio.initializedSoundSequence;
}
