import {
  ok,
  validateArray,
  validateBoolean,
  validateInteger,
  validateNumber,
  validateObject,
} from '../utils.js';
import type { Channel } from './channel.js';
import type { AudioSink, NoiseBurst, Track, Voicing } from './index.js';
import { type Mixer, mixer } from './mixer.js';
import { HERTZ_PER_UNIT } from './pitch.js';
import { validateNoise, validateParts } from './validation.js';
import type { Patch } from './percussion.js';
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
 * A looping patch lasts as long as it is asked for again: this many ticks after the last request it
 * ends by itself, so an interrupted move cannot leave it ringing.
 */
const LOOP_LEASE_TICKS = 8;

/** One pitched effect in progress, with channels and a mix of its own. */
interface Performance {
  readonly voicing: Voicing;
  /** Its predecessor's voices are still open. */
  replaces: boolean;
  /** Started on the first step, which sounds nothing. */
  channels?: readonly Channel[];
  readonly mixer: Mixer;
  readonly soundingMs: number[];
  /** Its last audible mix has been asked for. */
  endsBeforeNextTick: boolean;
}

const plainVoicings = new WeakMap<Track, Voicing>();

/**
 * A score without instruments still needs voices of its own, apart from the tune's. The sink knows
 * them by this object, so a track keeps the same one from one performance to the next.
 */
function voicingOf(track: Track): Voicing {
  if (track.voicing) {
    return track.voicing;
  }

  const voicing = plainVoicings.get(track) ?? {
    waves: track.parts.map(() => 'square' as const),
    bendMs: 0,
  };

  plainVoicings.set(track, voicing);

  return voicing;
}

/**
 * Play tracks through the supplied sink. Every effect sounds when it is asked for, over the music
 * and over each other: nothing is turned away or cut off for another cue. Asking again for a cue
 * that is still sounding starts it again, and its owner can stop it. The music keeps its own time,
 * and the sink turns it down under the cues that say so (`ducksMusic`).
 */
export function synthesizer(output: AudioSink): {
  readonly soundEnabled: boolean;
  readonly musicEnabled: boolean;
  /** Whether the theme has been started. */
  readonly musicPlaying: boolean;
  /** The pitched effects now performing, the oldest first. */
  readonly sounding: readonly Track[];
  /** Whether this pitched effect or held loop is sounding. */
  isPlaying(effect: Track): boolean;
  /** Start at the current clock reading. Pass each later reading to the returned function. */
  timer(start: number): (time: number) => void;
  /** Prepare a theme at its entry point, optionally adjusting its playback speed. */
  enqueue(music: Track, rate?: number): void;
  /** Start or resume the theme, ending any pitched effect. */
  playMusic(): void;
  /** Sound an effect over everything else, in place of an earlier instance of itself. */
  play(effect: Track, reason: string): void;
  /** End this effect, if it is sounding. */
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
  let musicInterval = AUDIO_INTERVAL_MS;
  let musicOn = false;
  // Whether the theme has sounded its first step since it was queued.
  let musicStarted = false;
  let musicMixer = mixer();
  const performances = new Map<Track, Performance>();
  // How many notes each music part had struck at the last mix.
  const struckNotes: number[] = [];
  // The looping patches now ringing, with the ticks each has left.
  const looping = new Map<Patch, number>();
  // Written steps the tune is owed while an effect's faster written-time ticks drive the clock.
  let musicSteps = 0;

  // Match the sink's attack and fade on every voice. Drop spent pitches from
  // the mix so they cannot dilute a later entrance or hold the speaker open.
  function effectPitches(
    track: Track,
    performance: Performance,
    channels: readonly Channel[],
    pitches: readonly number[],
  ): readonly number[] {
    const { decayMs, sustainMs = 0 } = track.voicing ?? {};
    const { soundingMs } = performance;

    if (!decayMs) {
      return pitches;
    }

    performance.endsBeforeNextTick = true;

    return pitches.map((pitch, index) => {
      const channel = channels[index];

      ok(channel, 'Each effect pitch needs its own channel');

      if (!channel.playing) {
        return 0;
      }

      const decay = decayMs[index];

      if (!decay) {
        performance.endsBeforeNextTick = false;

        return pitch;
      }

      const elapsed = soundingMs[index] ?? 0;
      const duration = sustainMs + decay;

      soundingMs[index] = pitch ? elapsed + AUDIO_INTERVAL_MS : 0;

      // A rest can precede a fresh attack. A released note that the mixer
      // no longer offers is already quiet.
      if (!channel.heard.pitch || (pitch && elapsed + AUDIO_INTERVAL_MS < duration)) {
        performance.endsBeforeNextTick = false;
      }

      return elapsed < duration ? pitch : 0;
    });
  }

  /** Which music parts have struck a new note since this was last asked. */
  function takeAttacks(music: readonly Channel[]): readonly boolean[] {
    return music.map(({ attacks }, index) => {
      const struck = attacks !== struckNotes[index];

      struckNotes[index] = attacks;

      return struck;
    });
  }

  function playPatch(patch: Patch): void {
    if (patch.loop) {
      const sounding = looping.has(patch);

      looping.set(patch, LOOP_LEASE_TICKS);

      if (sounding) {
        return;
      }
    }

    output.playPatch?.(patch);
  }

  /** End the loops nothing has asked for lately. */
  function expireLoops(): void {
    for (const [patch, ticks] of looping) {
      if (ticks > 1) {
        looping.set(patch, ticks - 1);
      } else {
        looping.delete(patch);
        output.stopPatch?.(patch);
      }
    }
  }

  /** Forget a performance and close its voices. */
  function end(track: Track): void {
    const performance = performances.get(track);

    if (performance) {
      performances.delete(track);
      output.releaseEffect?.(performance.voicing);
    }
  }

  /** Advance one effect by a step. False when that step finished it. */
  function step(track: Track, performance: Performance): boolean {
    const { channels } = performance;

    if (!channels) {
      // Close an earlier instance in the tick that sounds the new one, so a ducked tune does not
      // begin to swell back in between.
      if (performance.replaces) {
        output.releaseEffect?.(performance.voicing);
      }

      performance.channels = startChannels(track);

      return true;
    }

    const wasPlaying = channels.some((channel) => channel.playing);

    for (const channel of channels) {
      channel.step();
    }

    if (wasPlaying && !channels.some((channel) => channel.playing)) {
      end(track);

      return false;
    }

    return true;
  }

  /** Ask the sink for an effect's mix. */
  function refresh(track: Track, performance: Performance): void {
    const { channels, voicing } = performance;

    ok(channels, 'An effect is prepared before it sounds');
    const pitches = effectPitches(track, performance, channels, performance.mixer.next(channels));

    if (pitches.some((pitch) => pitch > 0)) {
      output.playTones(
        pitches.map((pitch) => pitch * HERTZ_PER_UNIT),
        voicing,
      );
    } else {
      // A gap inside an effect.
      output.releaseEffect?.(voicing);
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

  /** Carry the tune on beneath the pitched effects, at its own tempo. */
  function under(): void {
    if (!musicOn || !theme || !audio.musicEnabled || audio.pause) {
      return;
    }

    musicSteps += (STEPS_PER_TICK * AUDIO_INTERVAL_MS) / musicInterval;

    for (; musicSteps >= 1; musicSteps--) {
      stepMusic();
    }

    output.playTones(mixMusic(), undefined, takeAttacks(audio.music));
  }

  /** A tick of the tune alone. */
  function playTheme(): void {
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
      output.playTones(pitches, undefined, takeAttacks(audio.music));
    } else {
      output.silence();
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

    get sounding(): readonly Track[] {
      return [...performances.keys()];
    },

    isPlaying(effect: Track): boolean {
      return performances.has(effect) || (effect.patch !== undefined && looping.has(effect.patch));
    },

    timer(start: number): (time: number) => void {
      validateNumber(start, 'start');

      let origin = start;
      let interval = AUDIO_INTERVAL_MS;
      let ticks = 0;

      return (time) => {
        validateNumber(time, 'time');

        for (;;) {
          const next =
            audio.musicPlaying && performances.size === 0 && audio.pause === 0
              ? musicInterval
              : AUDIO_INTERVAL_MS;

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
          audio.tick();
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
      performances.clear();
      output.releaseEffect?.();
      musicOn = true;
    },

    play(effect: Track, why: string): void {
      validateTrack(effect);

      if (typeof why !== 'string' || !why.trim()) {
        throw new TypeError('An effect needs a non-empty reason');
      }

      if (!audio.soundEnabled) {
        return;
      }

      if (effect.patch) {
        playPatch(effect.patch);

        return;
      }

      // A repeat replaces its own earlier instance, and starts from its beginning.
      const replaces = performances.delete(effect);

      performances.set(effect, {
        replaces,
        voicing: voicingOf(effect),
        mixer: mixer(),
        soundingMs: [],
        endsBeforeNextTick: false,
      });
    },

    stop(effect: Track): void {
      validateTrack(effect);

      if (effect.patch) {
        looping.delete(effect.patch);
        output.stopPatch?.(effect.patch);
      }

      end(effect);
    },

    playNoise(noise: NoiseBurst): void {
      validateNoise(noise);

      output.playNoise(noise);
    },

    toggleSound(): void {
      audio.soundEnabled = !audio.soundEnabled;
      performances.clear();
      audio.silence();
    },

    toggleMusic(): void {
      audio.musicEnabled = !audio.musicEnabled;
      audio.silence();
    },

    /** Stop everything that is sounding, as a pause does. Pitched effects resume with the clock. */
    silence(): void {
      looping.clear();
      output.stopPatches?.();
      output.silence();
    },

    tick(): void {
      if (!audio.soundEnabled) {
        return;
      }

      expireLoops();

      for (const [track, performance] of performances) {
        if (performance.endsBeforeNextTick) {
          end(track);
        }
      }

      for (const [track, performance] of performances) {
        for (let count = 0; count < STEPS_PER_TICK; count++) {
          if (!step(track, performance)) {
            break;
          }
        }
      }

      if (performances.size === 0) {
        playTheme();

        return;
      }

      under();

      for (const [track, performance] of performances) {
        refresh(track, performance);
      }
    },
  };

  return audio;
}
