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

/** The cue that is playing. */
export function playingCue(audio) {
  return 'current' in audio ? audio.current : audio.soundSequence;
}

/** The cue whose voices have been started. */
export function startedCue(audio) {
  return 'started' in audio ? audio.started : audio.initializedSoundSequence;
}
