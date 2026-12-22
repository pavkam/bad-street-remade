// The sequencer of the recordings: one PC speaker, so one sound at a time. The game mixes its sounds freely
// (src/audio/synthesizer.ts); the recordings' tests keep this small player to read the same scores one by one,
// with the shipped channels and mixer. It is installed over an object, so that a game's own `audio` can be
// given the single speaker.

import { mixer } from '../../../dist/audio/mixer.js';
import { HERTZ_PER_UNIT } from '../../../dist/audio/pitch.js';
import { AUDIO_INTERVAL_MS, STEPS_PER_TICK } from '../../../dist/audio/time.js';

export function speaker(output, audio = {}) {
  let theme;
  let playing;
  let started;

  const properties = {
    output,
    soundEnabled: true,
    musicEnabled: true,
    restartPending: false,
    pause: 0,
    music: [],
    effects: [],
    audible: [],
    mixer: mixer(),

    get playing() {
      return playing;
    },

    get started() {
      return started;
    },

    timer(start) {
      let ticks = 0;

      return (time) => {
        while (time >= start + (ticks + 1) * AUDIO_INTERVAL_MS) {
          ticks++;
          audio.tick();
        }
      };
    },

    enqueue(track) {
      const music = track.channels();

      for (let step = 0; step < track.entersAfterSteps; step++) {
        for (const channel of music) {
          channel.step();
        }
      }

      theme = track;
      audio.pause = track.pauseSteps;
      audio.music = music;
    },

    select(track) {
      playing = track;
    },

    playMusic() {
      audio.select(theme);
      audio.restartPending = false;
    },

    play(effect) {
      // A cue of the game is a recording: only a score has parts to step through.
      if (!effect.parts) {
        audio.output.play?.(effect);

        return;
      }

      audio.select(effect);
      audio.restartPending = true;
    },

    stop(effect) {
      if (!effect.parts) {
        audio.output.stop?.(effect);
      }

      if (playing === effect) {
        audio.playMusic();
      }
    },

    playNoise(noise) {
      audio.output.playNoise(noise);
    },

    toggleSound() {
      audio.soundEnabled = !audio.soundEnabled;
      audio.silence();
    },

    toggleMusic() {
      audio.musicEnabled = !audio.musicEnabled;
      audio.silence();
    },

    silence() {
      audio.output.stopAll?.();
      audio.output.silence();
    },

    tick() {
      for (let count = 0; count < STEPS_PER_TICK; count++) {
        audio.step();
      }

      audio.refresh();
    },

    begin(track) {
      started = track;
      audio.restartPending = track === undefined;
    },

    step() {
      const track = playing;

      if (!track) {
        return;
      }

      const starts = audio.restartPending || started !== track;

      if (track === theme) {
        audio.stepMusic(track, starts);

        return;
      }

      if (starts) {
        // The first step prepares the effect. The next one sounds its first note.
        const effects = track.channels();

        audio.begin(track);
        audio.effects = effects;
        audio.mixer = mixer();
        audio.audible = audio.effects;

        return;
      }

      // Resume music only on the step that finishes the last active part.
      const wasPlaying = audio.effects.some((channel) => channel.playing);

      for (const channel of audio.effects) {
        channel.step();
      }

      if (wasPlaying && !audio.effects.some((channel) => channel.playing)) {
        audio.playMusic();
      }
    },

    stepMusic(track, starts) {
      if (starts && audio.pause > 0) {
        audio.pause--;

        return;
      }

      if (starts) {
        audio.begin(track);
      }

      audio.audible = audio.music;

      for (const channel of audio.music) {
        channel.step();
      }
    },

    refresh() {
      const pitches = started === playing ? audio.mixer.next(audio.audible) : [];

      if (pitches.some((pitch) => pitch > 0)) {
        audio.output.playTones(pitches.map((pitch) => pitch * HERTZ_PER_UNIT));
      } else {
        audio.output.silence();
      }
    },
  };

  return Object.defineProperties(audio, Object.getOwnPropertyDescriptors(properties));
}
