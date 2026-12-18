import { composer } from './composer.js';
import type { Beat, Track, Voice } from './index.js';
import { atOctave, NOTES, wrap } from './pitch.js';
import { type Wave, wave } from './wave.js';

const VOICES = 2;

export interface Channel {
  readonly heard: { pitch: number; struck: boolean };
  readonly playing: boolean;
  readonly wave: Wave;
  octave: number;
  note: number;
  pitch: number;
  struck: boolean;
  tied: boolean;
  stepsLeft: number;
  quiet(): void;
  step(): void;
  modulate(beat: Beat): void;
}

/** Plays one voice of a sound, a step at a time. Without a voice the channel rests. */
function channel(voice: Voice | undefined): Channel {
  let performance = voice && perform(voice(composer()));
  const state: Channel = {
    heard: { pitch: 0, struck: false },
    wave: wave(),
    octave: 0,
    /** The pitch of the note, and the one the voice is at on its way there. */
    note: 0,
    pitch: 0,
    struck: false,
    tied: false,
    stepsLeft: 0,

    get playing(): boolean {
      return performance !== undefined;
    },

    quiet(): void {
      state.heard.pitch = 0;
      state.heard.struck = false;
    },

    step(): void {
      if (performance === undefined) {
        return;
      }

      if (performance.next().done === true) {
        performance = undefined;

        return;
      }

      state.heard.pitch = state.pitch;
      state.heard.struck = state.struck;
    },

    /** Moves the pitch one step, as the beat has it. */
    modulate({ slide, vibrato }: Beat): void {
      if (slide !== undefined) {
        slideTowardNote(atOctave(slide, state.octave));
      } else if (!vibrato) {
        state.pitch = state.note;
      }

      if (!vibrato) {
        return;
      }

      if (slide !== undefined) {
        state.wave.follow(state.pitch, vibrato);
      } else {
        state.wave.swingAround(state.note, vibrato);
      }

      if (state.wave.step(vibrato)) {
        state.pitch = state.wave.pitch;
      }
    },
  };

  return state;

  /** Plays the beats of a voice: one `yield` a step. */
  function* perform(beats: Iterable<Beat>): Generator<undefined, void> {
    for (const beat of beats) {
      begin(beat);

      for (state.stepsLeft = beat.steps; state.stepsLeft > 0; state.stepsLeft--) {
        if (state.stepsLeft === 1 && beat.steps > 1 && !beat.tied) {
          state.struck = false;
        }

        state.modulate(beat);
        yield;
      }
    }
  }

  function begin({ sounds, tied }: Beat): void {
    if (sounds === 'rest') {
      state.note = 0;
      state.struck = false;
    } else if (sounds !== 'hold') {
      state.octave = sounds.octave;
      state.note = atOctave(NOTES[sounds.pitch], state.octave);
      state.struck = true;
    }

    if (!state.tied) {
      state.pitch = state.note;
    }

    state.tied = tied;
  }

  function slideTowardNote(distance: number): void {
    if (state.pitch < state.note) {
      state.pitch = Math.min(wrap(state.pitch + distance), state.note);
    } else if (state.pitch > state.note) {
      state.pitch = Math.max(wrap(state.pitch - distance), state.note);
    }
  }
}

export function channels(track?: Track): readonly Channel[] {
  return Array.from({ length: VOICES }, (_, index) => channel(track?.voices[index]));
}

/** One step of every voice; whether the last of them ended on it. */
export function stepChannels(voices: readonly Channel[]): 'ended' | 'continues' {
  const played = voices.some(({ playing }) => playing);

  for (const channel of voices) {
    channel.step();
  }

  return played && !voices.some(({ playing }) => playing) ? 'ended' : 'continues';
}

export function quietChannels(voices: readonly Channel[]): void {
  for (const channel of voices) {
    channel.quiet();
  }
}
