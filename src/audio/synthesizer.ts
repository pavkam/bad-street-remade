import type { Channel } from './channel.js';
import type { AudioSink, NoiseBurst, SoundSystem, Track } from './index.js';
import { mixer } from './mixer.js';
import { HERTZ_PER_UNIT } from './pitch.js';

const STEPS_PER_TICK = 2;

/**
 * Play tracks through the supplied sink. Each effect starts with fresh channels while music
 * keeps its place. Call `tick()` once per game tick to advance playback.
 */
export function synthesizer(output: AudioSink): SoundSystem {
  let theme: Track | undefined;
  let playing: Track | undefined;
  let priority = -Infinity;
  let reason: string | undefined;
  // A request can be cancelled between steps. Keep the last track we actually started.
  let started: Track | undefined;

  const empty: readonly Channel[] = [];
  const audio = {
    output,
    soundEnabled: true,
    musicEnabled: true,
    restartPending: false,
    pause: 0,
    music: empty,
    effects: empty,
    audible: empty,
    mixer: mixer(),

    get playing(): Track | undefined {
      return playing;
    },

    get reason(): string | undefined {
      return reason;
    },

    get started(): Track | undefined {
      return started;
    },

    enqueue(track: Track): void {
      theme = track;
      audio.pause = track.pauseSteps;
      audio.music = track.channels();

      for (let step = 0; step < track.entersAfterSteps; step++) {
        for (const channel of audio.music) {
          channel.step();
        }
      }
    },

    select(track: Track | undefined, rank: number, why?: string): void {
      playing = track;
      priority = rank;
      reason = why;
    },

    playMusic(): void {
      audio.select(theme, -Infinity);
      audio.restartPending = false;
    },

    play(effect: Track, rank: number, why: string): void {
      if (rank <= priority) {
        return;
      }

      audio.select(effect, rank, why);
      audio.restartPending = true;
    },

    stop(effect: Track): void {
      if (playing === effect) {
        audio.playMusic();
      }
    },

    playNoise(noise: NoiseBurst): void {
      audio.output.playNoise(noise);
    },

    toggleSound(): void {
      audio.soundEnabled = !audio.soundEnabled;
      audio.silence();
    },

    toggleMusic(): void {
      audio.musicEnabled = !audio.musicEnabled;
      audio.silence();
    },

    silence(): void {
      audio.output.silence();
    },

    tick(): void {
      if (!audio.soundEnabled) {
        return;
      }

      if (playing === theme && !audio.musicEnabled) {
        audio.silence();

        return;
      }

      for (let count = 0; count < STEPS_PER_TICK; count++) {
        audio.step();
      }

      audio.refresh();
    },

    begin(track: Track | undefined): void {
      started = track;
      audio.restartPending = track === undefined;
    },

    step(): void {
      const track = playing;

      if (!track) {
        return;
      }

      const starts = audio.restartPending || started !== track;

      if (track === theme) {
        audio.stepMusic(track, starts);

        return;
      }

      audio.pause = theme?.pauseSteps ?? 0;

      if (starts) {
        // The first step prepares the effect. The next one sounds its first note.
        audio.begin(track);
        audio.effects = track.channels();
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

    stepMusic(track: Track, starts: boolean): void {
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

    refresh(): void {
      // The theme can be waiting to resume while the channels still belong to a stopped effect.
      if (started !== playing) {
        audio.silence();

        return;
      }

      const pitches = audio.mixer.next(audio.audible);

      if (pitches.some((pitch) => pitch > 0)) {
        audio.output.playTones(pitches.map((pitch) => pitch * HERTZ_PER_UNIT));
      } else {
        audio.silence();
      }
    },
  };

  return audio;
}
