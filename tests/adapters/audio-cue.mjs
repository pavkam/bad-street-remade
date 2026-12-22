import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  nameOfSound,
  nameSounds,
  RECORDED_CUES,
  UNREACHABLE_CUES,
} from './recorded/cue-numbers.mjs';

// Tests play the 23 cues of the recordings by selector, and read what the
// single speaker (recorded/speaker.mjs) has started and what each voice does. Only these adapters inspect playback internals.

/** What the build in `root` plays for a recorded selector: its sound, nothing for 0 (silence). */
export async function soundsOf(root) {
  const shipped = await import(pathToFileURL(resolve(root, 'dist/sounds/index.js')));

  nameSounds(shipped);

  // The recordings describe the pitched scores: they stand in for the percussion that replaced them.
  const { retired } = await import('../audio-cues/retired-cues/index.mjs');
  const pitched = await import('./pitched-scores.mjs');

  nameSounds(retired);
  nameSounds(pitched);

  const unreachable = await Promise.all(
    UNREACHABLE_CUES.map(
      (name) => import(new URL(`../audio-cues/unreachable-cues/${name}.mjs`, import.meta.url)),
    ),
  );

  unreachable.forEach(nameSounds);

  const all = [retired, pitched, shipped, ...unreachable].flatMap((exported) =>
    Object.values(exported),
  );
  const sounds = RECORDED_CUES.map((name) => all.find((sound) => nameOfSound(sound) === name));
  const missing = RECORDED_CUES.filter((name, cue) => name !== 'silence' && !sounds[cue]);

  if (missing.length > 0) {
    throw new Error(`${root} has no sound for ${missing.join(', ')}`);
  }

  return (selector) => sounds[selector];
}

/** Makes `sound` the one playing; `started` is the one whose voices count as started (nothing starts `sound` afresh). */
export function startCue(audio, sound, ...started) {
  audio.select(sound);

  if (started.length > 0) {
    audio.begin(started[0]);
  }
}

/** The sound whose voices have been started. */
export function startedCue(audio) {
  return audio.restartPending ? undefined : audio.started;
}

/** The voice the output played last, as the recordings number them: 0 or 2. */
export function speakerVoice(audio) {
  return audio.lastVoice ?? 0;
}

/** Plays one step, half a tick, without asking the output for anything. */
export function advanceStep(audio) {
  audio.step();
}

/** The frozen UI trace predates the restored middle part. Keep that slot silent here. */
export function offeredByVoices(audio) {
  const quiet = { pitch: 0, struck: false };

  return [audio.audible[0]?.heard ?? quiet, quiet, audio.audible[2]?.heard ?? quiet];
}

/** Three music slots followed by three effect slots in the original recordings. */
export function channelOfTrack(audio, track) {
  const TRACKS = 3;
  const channel = (track < TRACKS ? audio.music : audio.effects)[track % TRACKS];

  // Phrasing records the original target separately from the pitch being played.
  return { ...channel, note: channel.scoredNote ?? channel.note };
}

/** One refresh of the output, and what it asked for: the voice and its frequency, both null for silence. */
export function refreshed(audio) {
  const { output } = audio;
  let frequencyHz = null;

  audio.output = {
    ...output,
    playTones: ([hertz]) => {
      frequencyHz = hertz;
    },
    silence() {},
  };

  try {
    audio.refresh();
  } finally {
    audio.output = output;
  }

  return { voice: frequencyHz === null ? null : speakerVoice(audio), frequencyHz };
}
