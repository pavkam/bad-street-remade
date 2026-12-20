import {
  ok,
  validateArray,
  validateBoolean,
  validateInteger,
  validateNumber,
  validateObject,
} from '../utils.js';
import type { Channel } from './channel.js';
import type { AudioSink, NoiseBurst, Track } from './index.js';
import { mixer } from './mixer.js';
import { HERTZ_PER_UNIT } from './pitch.js';
import { validateNoise, validateParts } from './validation.js';
import { STEPS_PER_TICK } from './time.js';

function validateTrack(track: Track): void {
  validateObject(track, 'track');
  validateParts(track.parts);
  validateInteger(track.entersAfterSteps, 'track.entersAfterSteps');
  validateInteger(track.pauseSteps, 'track.pauseSteps');

  if (typeof track.channels !== 'function') {
    throw new TypeError('A track must provide channels()');
  }
}

function startChannels(track: Track): readonly Channel[] {
  const channels = track.channels();

  validateArray(channels, 'channels');

  if (channels.length !== track.parts.length) {
    throw new TypeError('A track must start one channel per part');
  }

  for (const channel of channels) {
    validateObject(channel, 'channel');
    validateBoolean(channel.playing, 'channel.playing');

    if (typeof channel.step !== 'function') {
      throw new TypeError('Invalid playback channel');
    }
  }

  return channels;
}

/**
 * Play tracks through the supplied sink. Each effect starts with fresh channels while music
 * keeps its place. Call `tick()` every `AUDIO_INTERVAL_MS` to advance playback.
 */
export function synthesizer(output: AudioSink): {
  readonly soundEnabled: boolean;
  readonly musicEnabled: boolean;
  readonly playing: Track | undefined;
  readonly reason: string | undefined;
  /** Prepare a theme at its entry point. */
  enqueue(music: Track): void;
  /** Resume the theme, cancelling any pending effect. */
  playMusic(): void;
  /** Request an effect with strictly higher priority than the current selection. */
  play(effect: Track, priority: number, reason: string): void;
  /** Resume music only if this effect is selected. */
  stop(effect: Track): void;
  playNoise(noise: NoiseBurst): void;
  toggleSound(): void;
  toggleMusic(): void;
  silence(): void;
  tick(): void;
} {
  validateObject(output, 'output');

  if (
    typeof output.playTones !== 'function' ||
    typeof output.playNoise !== 'function' ||
    typeof output.silence !== 'function'
  ) {
    throw new TypeError('Audio output must implement playTones, playNoise and silence');
  }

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
      validateTrack(track);

      const music = startChannels(track);

      for (let step = 0; step < track.entersAfterSteps; step++) {
        for (const channel of music) {
          channel.step();
        }
      }

      theme = track;
      audio.pause = track.pauseSteps;
      audio.music = music;
    },

    select(track: Track | undefined, rank: number, why?: string): void {
      ok(
        Number.isFinite(rank) || rank === -Infinity,
        'A selection needs a priority or the music sentinel',
      );
      playing = track;
      priority = rank;
      reason = why;
    },

    playMusic(): void {
      audio.select(theme, -Infinity);
      audio.restartPending = false;
    },

    play(effect: Track, rank: number, why: string): void {
      validateTrack(effect);
      validateNumber(rank, 'rank');

      if (typeof why !== 'string' || !why.trim()) {
        throw new TypeError('An effect needs a non-empty reason');
      }

      if (rank <= priority) {
        return;
      }

      audio.select(effect, rank, why);
      audio.restartPending = true;
    },

    stop(effect: Track): void {
      validateTrack(effect);

      if (playing === effect) {
        audio.playMusic();
      }
    },

    playNoise(noise: NoiseBurst): void {
      validateNoise(noise);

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
        const effects = startChannels(track);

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

    stepMusic(track: Track, starts: boolean): void {
      ok(track === theme, 'Only the queued theme can advance the music');
      ok(audio.pause >= 0, 'The music pause cannot be negative');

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

      ok(pitches.length === audio.audible.length, 'The mixer must preserve every channel slot');

      if (pitches.some((pitch) => pitch > 0)) {
        audio.output.playTones(
          pitches.map((pitch) => pitch * HERTZ_PER_UNIT),
          playing?.voicing,
        );
      } else {
        audio.silence();
      }
    },
  };

  return audio;
}
