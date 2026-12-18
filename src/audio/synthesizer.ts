import { type Channel, channels, quietChannels, stepChannels } from './channel.js';
import type { AudioSink, Noise, SoundSystem, Track } from './index.js';
import { type Mixer, mixer } from './mixer.js';
import { HERTZ_PER_UNIT } from './pitch.js';

const STEPS_PER_TICK = 2;

interface Synthesizer extends SoundSystem {
  output: AudioSink;
  soundEnabled: boolean;
  musicEnabled: boolean;
  track: Track | undefined;
  selected: Track | undefined;
  priority: number;
  asked: string | undefined;
  started: Track | undefined;
  restartPending: boolean;
  pause: number;
  music: readonly Channel[];
  effects: readonly Channel[];
  mixer: Mixer;
  audible: readonly Channel[];
  step(): void;
  stepTrack(track: Track, starts: boolean): void;
  stepEffect(effect: Track, starts: boolean): void;
  begin(track: Track): void;
  refresh(): void;
}

/** Plays music and the effects over it, on an output that sounds one tone at a time. */
export function synthesizer(output: AudioSink): SoundSystem {
  const effects = channels();
  const audio: Synthesizer = {
    output,
    soundEnabled: true,
    musicEnabled: true,
    track: undefined,
    /** What plays, either an effect or the music. */
    selected: undefined,
    /** Every effect plays over the music. */
    priority: -Infinity,
    asked: undefined,
    /** What was started last, and whether to start it again all the same. */
    started: undefined,
    restartPending: false,
    /** Steps until the music is heard, once it is its turn. */
    pause: 0,
    music: channels(),
    effects,
    mixer: mixer(),
    audible: effects,

    get playing(): Track | undefined {
      return audio.selected;
    },

    get reason(): string | undefined {
      return audio.asked;
    },

    enqueue(track: Track): void {
      audio.track = track;
      audio.pause = track.pauseSteps;
      audio.music = channels(track);

      for (let over = 0; over < track.entersAfterSteps; over++) {
        stepChannels(audio.music);
      }
    },

    playMusic(): void {
      audio.selected = audio.track;
      audio.priority = -Infinity;
      audio.asked = undefined;
      audio.restartPending = false;
    },

    play(effect: Track, priority: number, reason: string): void {
      if (priority <= audio.priority) {
        return;
      }

      audio.selected = effect;
      audio.priority = priority;
      audio.asked = reason;
      audio.restartPending = true;
    },

    stop(effect: Track): void {
      if (audio.selected === effect) {
        audio.playMusic();
      }
    },

    playNoise(noise: Noise): void {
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

      if (audio.selected === audio.track && !audio.musicEnabled) {
        audio.silence();

        return;
      }

      for (let count = 0; count < STEPS_PER_TICK; count++) {
        audio.step();
      }

      audio.refresh();
    },

    step(): void {
      const { selected, track } = audio;

      if (selected === undefined) {
        return;
      }

      const starts = audio.restartPending || audio.started !== selected;

      if (selected === track) {
        audio.stepTrack(track, starts);
      } else {
        audio.stepEffect(selected, starts);
      }
    },

    stepTrack(track: Track, starts: boolean): void {
      if (starts) {
        if (audio.pause > 0) {
          audio.pause--;

          return;
        }

        audio.begin(track);
        quietChannels(audio.music);
      }

      audio.audible = audio.music;
      stepChannels(audio.music);
    },

    /** The first step of an effect only gets its voices ready. After its last one the music comes back. */
    stepEffect(effect: Track, starts: boolean): void {
      audio.pause = audio.track?.pauseSteps ?? 0;

      if (starts) {
        audio.begin(effect);
        // Each effect starts with fresh channels and a fresh mixer so it always sounds the same.
        audio.effects = channels(effect);
        audio.mixer = mixer();
        audio.audible = audio.effects;

        return;
      }

      if (stepChannels(audio.effects) === 'ended') {
        audio.playMusic();
      }
    },

    begin(track: Track): void {
      audio.started = track;
      audio.restartPending = false;
    },

    /** Asks the output for what is new. */
    refresh(): void {
      const pitch = audio.mixer.next(audio.audible);

      if (pitch === undefined) {
        audio.silence();

        return;
      }

      audio.output.playTone(pitch * HERTZ_PER_UNIT);
    },
  };

  return audio;
}
