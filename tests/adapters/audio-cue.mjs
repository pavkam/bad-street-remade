import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { RECORDED_CUES, UNREACHABLE_CUES } from './recorded/cue-numbers.mjs';

// Tests play the 23 cues of the recordings by selector, whatever their strength, and read what the
// synthesizer has started and what each voice does; the game itself only asks (`SoundSystem`), so these
// reach into its private parts. The archived original checkout, which the same recorders drive, holds its
// cues by number in two public fields.

/**
 * What the build in `root` plays for a recorded selector: its sound, nothing for 0 (silence). The archived
 * checkout has no sound modules and takes the selector itself.
 */
export async function soundsOf(root) {
  if (!existsSync(resolve(root, 'dist/sounds'))) {
    return (selector) => selector;
  }

  const sounds = await Promise.all(
    RECORDED_CUES.map(async (name) => {
      if (name === 'silence') {
        return undefined;
      }

      const url = UNREACHABLE_CUES.includes(name)
        ? new URL(`../audio-cues/unreachable-cues/${name}.mjs`, import.meta.url)
        : pathToFileURL(resolve(root, `dist/sounds/${name}.js`));
      const exported = Object.values(await import(url)).find((sound) => sound.name === name);

      if (exported === undefined) {
        throw new Error(`${url} has no sound named ${name}`);
      }

      return exported;
    }),
  );

  return (selector) => sounds[selector];
}

/** Makes `sound` the one playing; `started` is the one whose voices count as started (nothing starts `sound` afresh). */
export function startCue(audio, sound, ...started) {
  if ('soundSequence' in audio) {
    audio.soundSequence = sound;

    if (started.length > 0) {
      [audio.initializedSoundSequence] = started;
    }

    return;
  }

  audio.selected = sound;

  if (started.length > 0) {
    [audio.started] = started;
    audio.restartPending = audio.started === undefined;
  }
}

/** The sound whose voices have been started. */
export function startedCue(audio) {
  if ('soundSequence' in audio) {
    return audio.initializedSoundSequence;
  }

  return audio.restartPending ? undefined : audio.started;
}

/** The voice the output played last, as the recordings number them: 0 or 2. */
export function speakerVoice(audio) {
  if ('soundSequence' in audio) {
    return audio.speakerVoiceCursor;
  }

  return audio.thirdHeardLast ? 2 : 0;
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
