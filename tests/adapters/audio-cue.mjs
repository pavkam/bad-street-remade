import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  nameOfSound,
  nameSounds,
  priorityOf,
  RECORDED_CUES,
  UNREACHABLE_CUES,
} from './recorded/cue-numbers.mjs';

// Tests play the 23 cues of the recordings by selector, whatever their priority, and read what the
// synthesizer has started and what each voice does; the game itself only asks (`SoundSystem`), so these
// reach into its private parts.

/** What the build in `root` plays for a recorded selector: its sound, nothing for 0 (silence). */
export async function soundsOf(root) {
  const shipped = await import(pathToFileURL(resolve(root, 'dist/sounds/index.js')));

  nameSounds(shipped);

  const unreachable = await Promise.all(
    UNREACHABLE_CUES.map(
      (name) => import(new URL(`../audio-cues/unreachable-cues/${name}.mjs`, import.meta.url)),
    ),
  );

  unreachable.forEach(nameSounds);

  const all = [shipped, ...unreachable].flatMap((exported) => Object.values(exported));
  const sounds = RECORDED_CUES.map((name) => all.find((sound) => nameOfSound(sound) === name));
  const missing = RECORDED_CUES.filter((name, cue) => name !== 'silence' && !sounds[cue]);

  if (missing.length > 0) {
    throw new Error(`${root} has no sound for ${missing.join(', ')}`);
  }

  return (selector) => sounds[selector];
}

/** Makes `sound` the one playing; `started` is the one whose voices count as started (nothing starts `sound` afresh). */
export function startCue(audio, sound, ...started) {
  audio.selected = sound;
  audio.priority = priorityOf(sound);

  if (started.length > 0) {
    [audio.started] = started;
    audio.restartPending = audio.started === undefined;
  }
}

/** The sound whose voices have been started. */
export function startedCue(audio) {
  return audio.restartPending ? undefined : audio.started;
}

/** The voice the output played last, as the recordings number them: 0 or 2. */
export function speakerVoice(audio) {
  return audio.mixer.thirdHeardLast ? 2 : 0;
}

/** Plays one step, half a tick, without asking the output for anything. */
export function advanceStep(audio) {
  audio.step();
}

/** What each of the three voices offers the output: its pitch and whether its note is still struck. */
export function offeredByVoices(audio) {
  return audio.audible.map(({ heard }) => heard);
}

/** One refresh of the output, and what it asked for: the voice and its frequency, both null for silence. */
export function refreshed(audio) {
  const { output } = audio;
  let frequencyHz = null;

  audio.output = {
    ...output,
    playTone: (hertz) => {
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
