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

/** More pitched effects than this at once cannot be told apart: the oldest makes room. */
const MOST_PERFORMANCES = 24;

/** One pitched effect in progress, with channels and a mix of its own. */
interface Performance {
  readonly track: Track;
  /** The sink tells performances apart by this object. */
  readonly voicing: Voicing;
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
 * Play tracks through the supplied sink. Every effect sounds when it is asked for, to its end, over the
 * music and over each other: nothing is turned away or cut off for another cue, not even for another
 * request of the same one. Only its owner can stop it. The music keeps its own time, and the sink turns
 * each sound down under those of a higher priority.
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
  /** The pitched effects now performing, the oldest first. */
  const performances = new Set<Performance>();
  // How many notes each music part had struck at the last mix.
  const struckNotes: number[] = [];
  // The looping patches now ringing, with the ticks each has left.
  const looping = new Map<Patch, number>();
  // Written steps the tune is owed while an effect's faster written-time ticks drive the clock.
  let musicSteps = 0;

  // Match the sink's attack and fade on every voice. Drop spent pitches from
  // the mix so they cannot dilute a later entrance or hold the speaker open.
  function effectPitches(
    performance: Performance,
    channels: readonly Channel[],
    pitches: readonly number[],
  ): readonly number[] {
    const { track, soundingMs } = performance;
    const { decayMs, sustainMs = 0 } = track.voicing ?? {};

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
  function end(performance: Performance): void {
    if (performances.delete(performance)) {
      output.releaseEffect?.(performance.voicing);
    }
  }

  /** The performances of this effect now sounding. */
  function performing(track: Track): Performance[] {
    return [...performances].filter((performance) => performance.track === track);
  }

  /** Advance one effect by a step. False when that step finished it. */
  function step(performance: Performance): boolean {
    const { channels } = performance;

    if (!channels) {
      performance.channels = startChannels(performance.track);

      return true;
    }

    const wasPlaying = channels.some((channel) => channel.playing);

    for (const channel of channels) {
      channel.step();
    }

    if (wasPlaying && !channels.some((channel) => channel.playing)) {
      end(performance);

      return false;
    }

    return true;
  }

  /** Ask the sink for an effect's mix. */
  function refresh(performance: Performance): void {
    const { channels, voicing } = performance;

    ok(channels, 'An effect is prepared before it sounds');
    const pitches = effectPitches(performance, channels, performance.mixer.next(channels));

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
      return [...new Set([...performances].map(({ track }) => track))];
    },

    isPlaying(effect: Track): boolean {
      return (
        performing(effect).length > 0 || (effect.patch !== undefined && looping.has(effect.patch))
      );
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

      const [oldest] = performances;

      if (oldest && performances.size >= MOST_PERFORMANCES) {
        end(oldest);
      }

      // A repeat sounds beside its earlier instance, so it needs a voicing of its own.
      const voicing = voicingOf(effect);
      const taken = performing(effect).some((performance) => performance.voicing === voicing);

      performances.add({
        track: effect,
        voicing: taken ? { ...voicing } : voicing,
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

      performing(effect).forEach(end);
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

      for (const performance of performances) {
        if (performance.endsBeforeNextTick) {
          end(performance);
        }
      }

      for (const performance of performances) {
        for (let count = 0; count < STEPS_PER_TICK; count++) {
          if (!step(performance)) {
            break;
          }
        }
      }

      if (performances.size === 0) {
        playTheme();

        return;
      }

      under();

      performances.forEach(refresh);
    },
  };

  return audio;
}
