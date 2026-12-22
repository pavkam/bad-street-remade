import {
  validateArray,
  validateBoolean,
  validateInteger,
  validateNumber,
  validateObject,
} from '../utils.js';
import type { Channel } from './channel.js';
import type { AudioSink, Beat, Cue, NoiseBurst, Track } from './index.js';
import { mixer } from './mixer.js';
import { HERTZ_PER_UNIT } from './pitch.js';
import { validateCue, validateNoise, validateParts } from './validation.js';
import { AUDIO_INTERVAL_MS, STEPS_PER_TICK } from './time.js';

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
 * A looping cue lasts as long as it is asked for again: this many ticks after the last request it
 * ends by itself, so an interrupted move cannot leave it ringing.
 */
const LOOP_LEASE_TICKS = 8;

/**
 * Play the music and the cues through the supplied sink. The music is performed from its score, a tick at a
 * time, and keeps its own time whatever else sounds. Every cue sounds when it is asked for, to its end,
 * over the music and over the others: nothing is turned away or cut off for another cue, not even for
 * another request of the same one. Only its owner can stop it. The sink turns each sound down under those
 * of a higher priority.
 */
export function synthesizer(output: AudioSink): {
  readonly soundEnabled: boolean;
  readonly musicEnabled: boolean;
  /** Whether the theme has been started. */
  readonly musicPlaying: boolean;
  /** Whether this held loop is sounding. */
  isHeld(cue: Cue): boolean;
  /** Start at the current clock reading. Pass each later reading to the returned function. */
  timer(start: number): (time: number) => void;
  /** Prepare a theme at its entry point, optionally adjusting its playback speed. */
  enqueue(music: Track, rate?: number): void;
  /** Start or resume the theme. */
  playMusic(): void;
  /** Sound a cue over everything else. */
  play(cue: Cue, reason: string): void;
  /** End this cue, if it is sounding. */
  stop(cue: Cue): void;
  playNoise(noise: NoiseBurst): void;
  toggleSound(): void;
  toggleMusic(): void;
  silence(): void;
  /** Play a tick of the music, on its `beat` if it has one. */
  tick(beat?: Beat): void;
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
  let musicInterval = AUDIO_INTERVAL_MS;
  let musicOn = false;
  // Whether the theme has sounded its first step since it was queued.
  let musicStarted = false;
  let musicMixer = mixer();
  // How many notes each music part had struck at the last mix.
  const struckNotes: number[] = [];
  // The looping cues now ringing, with the ticks each has left.
  const looping = new Map<Cue, number>();

  /** Which music parts have struck a new note since this was last asked. */
  function takeAttacks(music: readonly Channel[]): readonly boolean[] {
    return music.map(({ attacks }, index) => {
      const struck = attacks !== struckNotes[index];

      struckNotes[index] = attacks;

      return struck;
    });
  }

  /** End the loops nothing has asked for lately. */
  function expireLoops(): void {
    for (const [cue, ticks] of looping) {
      if (ticks > 1) {
        looping.set(cue, ticks - 1);
      } else {
        looping.delete(cue);
        output.stop?.(cue);
      }
    }
  }

  /** Ask the sink for the tune's mix, rests included, on the tune's own voices. */
  function mixMusic(): readonly number[] {
    return musicMixer.next(audio.music).map((pitch) => pitch * HERTZ_PER_UNIT);
  }

  function stepMusic(): void {
    for (const channel of audio.music) {
      channel.step();
    }

    musicStarted = true;
  }

  /** A tick of the tune. */
  function playTheme(beat?: Beat): void {
    if (!musicOn || !theme || !audio.musicEnabled) {
      output.silence();

      return;
    }

    for (let count = 0; count < STEPS_PER_TICK; count++) {
      if (audio.pause > 0) {
        audio.pause--;
      } else {
        stepMusic();
      }
    }

    const pitches = musicStarted ? mixMusic() : [];

    if (pitches.some((pitch) => pitch > 0)) {
      output.playTones(pitches, takeAttacks(audio.music), beat);
    } else {
      output.silence(beat);
    }
  }

  const empty: readonly Channel[] = [];
  const audio = {
    output,
    soundEnabled: true,
    musicEnabled: true,
    pause: 0,
    music: empty,

    get musicPlaying(): boolean {
      return musicOn && theme !== undefined;
    },

    isHeld(cue: Cue): boolean {
      return looping.has(cue);
    },

    timer(start: number): (time: number) => void {
      validateNumber(start, 'start');

      let origin = start;
      let interval = AUDIO_INTERVAL_MS;
      let ticks = 0;

      return (time) => {
        validateNumber(time, 'time');

        for (;;) {
          const next = audio.musicPlaying && audio.pause === 0 ? musicInterval : AUDIO_INTERVAL_MS;

          // Anchor each tempo change at the last tick. Derive deadlines from the
          // origin so late wakes and fractional milliseconds never accumulate.
          if (interval !== next) {
            origin += ticks * interval;
            ticks = 0;
            interval = next;
          }

          if (time < origin + (ticks + 1) * interval) {
            return;
          }

          ticks++;
          audio.tick({ due: origin + ticks * interval, now: time });
        }
      };
    },

    enqueue(track: Track, rate = 1): void {
      validateTrack(track);
      validateNumber(rate, 'rate');

      if (rate <= 0 || rate > 1 || !Number.isFinite(AUDIO_INTERVAL_MS / rate)) {
        throw new RangeError('rate must give a finite interval at or below the written tempo');
      }

      const music = startChannels(track);

      for (let count = 0; count < track.entersAfterSteps; count++) {
        for (const channel of music) {
          channel.step();
        }
      }

      theme = track;
      musicStarted = false;
      musicMixer = mixer();
      struckNotes.length = 0;
      musicInterval = AUDIO_INTERVAL_MS / rate;
      audio.pause = track.pauseSteps;
      audio.music = music;
    },

    playMusic(): void {
      musicOn = true;
    },

    play(cue: Cue, why: string): void {
      validateCue(cue);

      if (typeof why !== 'string' || !why.trim()) {
        throw new TypeError('A cue needs a non-empty reason');
      }

      if (!audio.soundEnabled) {
        return;
      }

      if (cue.loop) {
        const sounding = looping.has(cue);

        looping.set(cue, LOOP_LEASE_TICKS);

        if (sounding) {
          return;
        }
      }

      output.play?.(cue);
    },

    stop(cue: Cue): void {
      validateCue(cue);
      looping.delete(cue);
      output.stop?.(cue);
    },

    playNoise(noise: NoiseBurst): void {
      validateNoise(noise);

      output.playNoise(noise);
    },

    toggleSound(): void {
      audio.soundEnabled = !audio.soundEnabled;
      audio.silence();
    },

    /** The effects play on. */
    toggleMusic(): void {
      audio.musicEnabled = !audio.musicEnabled;
      output.silence();
    },

    /** Stop everything that is sounding. The music picks up where it was at the next tick. */
    silence(): void {
      looping.clear();
      output.stopAll?.();
      output.silence();
    },

    tick(beat?: Beat): void {
      if (!audio.soundEnabled) {
        return;
      }

      expireLoops();
      playTheme(beat);
    },
  };

  return audio;
}
