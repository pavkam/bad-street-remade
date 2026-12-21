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

/**
 * Play tracks through the supplied sink. Each effect starts with fresh channels while music
 * keeps its place. The timer advances both at their own pace.
 */
export function synthesizer(output: AudioSink): {
  readonly soundEnabled: boolean;
  readonly musicEnabled: boolean;
  readonly playing: Track | undefined;
  readonly reason: string | undefined;
  /** Start at the current clock reading. Pass each later reading to the returned function. */
  timer(start: number): (time: number) => void;
  /** Prepare a theme at its entry point, optionally adjusting its playback speed. */
  enqueue(music: Track, rate?: number): void;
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
  let musicInterval = AUDIO_INTERVAL_MS;
  let playing: Track | undefined;
  let priority = -Infinity;
  let reason: string | undefined;
  // A request can be cancelled between steps. Keep the last track we actually started.
  let started: Track | undefined;
  let musicMixer = mixer();
  // How many notes each music part had struck at the last mix.
  const struckNotes: number[] = [];
  const soundingMs: number[] = [];
  // The looping patches now ringing, with the ticks each has left.
  const looping = new Map<Patch, number>();
  // Written steps the tune is owed while an effect's faster written-time ticks drive the clock.
  let musicSteps = 0;
  let endsBeforeNextTick = false;

  // Match the sink's attack and fade on every voice. Drop spent pitches from
  // the mix so they cannot dilute a later entrance or hold the speaker open.
  function effectPitches(track: Track, pitches: readonly number[]): readonly number[] {
    const { decayMs, sustainMs = 0 } = track.voicing ?? {};

    if (!decayMs) {
      return pitches;
    }

    endsBeforeNextTick = true;

    return pitches.map((pitch, index) => {
      const channel = audio.effects[index];

      ok(channel, 'Each effect pitch needs its own channel');

      if (!channel.playing) {
        return 0;
      }

      const decay = decayMs[index];

      if (!decay) {
        endsBeforeNextTick = false;

        return pitch;
      }

      const elapsed = soundingMs[index] ?? 0;
      const duration = sustainMs + decay;

      soundingMs[index] = pitch ? elapsed + AUDIO_INTERVAL_MS : 0;

      // A rest can precede a fresh attack. A released note that the mixer
      // no longer offers is already quiet.
      if (!channel.heard.pitch || (pitch && elapsed + AUDIO_INTERVAL_MS < duration)) {
        endsBeforeNextTick = false;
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
    if (!audio.soundEnabled) {
      return;
    }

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

    timer(start: number): (time: number) => void {
      validateNumber(start, 'start');

      let origin = start;
      let interval = AUDIO_INTERVAL_MS;
      let ticks = 0;

      return (time) => {
        validateNumber(time, 'time');

        for (;;) {
          const next =
            theme && playing === theme && audio.pause === 0 ? musicInterval : AUDIO_INTERVAL_MS;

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

      for (let step = 0; step < track.entersAfterSteps; step++) {
        for (const channel of music) {
          channel.step();
        }
      }

      theme = track;
      musicMixer = mixer();
      struckNotes.length = 0;
      musicInterval = AUDIO_INTERVAL_MS / rate;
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
      endsBeforeNextTick = false;
    },

    playMusic(): void {
      audio.output.releaseEffect?.();
      audio.select(theme, -Infinity);
      audio.restartPending = false;
    },

    play(effect: Track, rank: number, why: string): void {
      validateTrack(effect);
      validateNumber(rank, 'rank');

      if (typeof why !== 'string' || !why.trim()) {
        throw new TypeError('An effect needs a non-empty reason');
      }

      // Percussive sounds mix freely; only the pitched effects share voices and take turns.
      if (effect.patch) {
        playPatch(effect.patch);

        return;
      }

      if (rank <= priority && !endsBeforeNextTick) {
        return;
      }

      audio.select(effect, rank, why);
      audio.restartPending = true;
    },

    stop(effect: Track): void {
      validateTrack(effect);

      if (effect.patch) {
        looping.delete(effect.patch);
        audio.output.stopPatch?.(effect.patch);
      }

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

    /** Stop everything that is sounding, as a pause does. */
    silence(): void {
      looping.clear();
      audio.output.stopPatches?.();
      audio.output.silence();
    },

    tick(): void {
      if (!audio.soundEnabled) {
        return;
      }

      expireLoops();

      if (endsBeforeNextTick) {
        audio.playMusic();
      }

      const effect = playing;

      if (effect && effect !== theme) {
        if (
          audio.restartPending &&
          effect.voicing?.decayMs &&
          started?.voicing === effect.voicing
        ) {
          // A repeat with no intervening music must strike a fresh envelope.
          audio.output.silence();
        }

        for (let count = 0; count < STEPS_PER_TICK && playing === effect; count++) {
          audio.step();
        }

        if (playing === effect) {
          audio.under();
          audio.refresh();

          return;
        }
      }

      // Hand the entire tick back to the suspended music, even when a score
      // ran out halfway through the batch. Keep its own mixer and note phase.
      if (!theme || playing !== theme || !audio.musicEnabled) {
        audio.output.silence();

        return;
      }

      for (let count = 0; count < STEPS_PER_TICK; count++) {
        audio.step();
      }

      audio.refresh();
    },

    /** Carry the tune on beneath a pitched effect, at its own tempo. */
    under(): void {
      if (!theme || !audio.musicEnabled || audio.pause) {
        return;
      }

      musicSteps += (STEPS_PER_TICK * AUDIO_INTERVAL_MS) / musicInterval;

      for (; musicSteps >= 1; musicSteps--) {
        for (const channel of audio.music) {
          channel.step();
        }
      }

      // The same request as when the tune plays alone, rests included, on the tune's own voices.
      output.playTones(
        musicMixer.next(audio.music).map((pitch) => pitch * HERTZ_PER_UNIT),
        undefined,
        takeAttacks(audio.music),
      );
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

      if (starts) {
        // The first step prepares the effect. The next one sounds its first note.
        const effects = startChannels(track);

        audio.begin(track);
        soundingMs.length = 0;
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
      if (started !== playing) {
        audio.output.silence();

        return;
      }

      const sounding = playing;
      const pitched = sounding !== undefined && sounding !== theme;
      const pitches = pitched
        ? effectPitches(sounding, audio.mixer.next(audio.effects))
        : musicMixer.next(audio.music);

      ok(pitches.length === audio.audible.length, 'The mixer must preserve every channel slot');

      if (pitches.some((pitch) => pitch > 0)) {
        audio.output.playTones(
          pitches.map((pitch) => pitch * HERTZ_PER_UNIT),
          sounding?.voicing,
          pitched ? undefined : takeAttacks(audio.music),
        );
      } else if (pitched) {
        // A gap inside an effect: the tune is still going underneath.
        audio.output.releaseEffect?.();
      } else {
        audio.output.silence();
      }
    },
  };

  return audio;
}
