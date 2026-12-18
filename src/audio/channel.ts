import type { Instruction, Part, Track } from './index.js';
import { atOctave, PITCH_RANGE, tuned, wrap } from './pitch.js';
import { type Vibrato, vibrato } from './vibrato.js';

const CHANNELS = 2;

export interface Channel {
  readonly heard: { pitch: number; struck: boolean };
  readonly playing: boolean;
  readonly vibrato: Vibrato;
  octave: number;
  note: number;
  pitch: number;
  struck: boolean;
  tied: boolean;
  stepsLeft: number;
  quiet(): void;
  step(): void;
  modulate(instruction: Instruction): void;
}

/** A channel plays one part of a track. The spare channel rests on a single-part track. */
function channel(part: Part | undefined): Channel {
  let distance = 0;
  let performance = part && perform(part());
  const state: Channel = {
    heard: { pitch: 0, struck: false },
    vibrato: vibrato(),
    octave: 0,
    /** The target pitch and the current pitch on the way there. */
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

    /** Moves the pitch one step, as the instruction has it. */
    modulate({ slide, vibrato, glide, steps }: Instruction): void {
      const elapsed = steps - state.stepsLeft;

      if (glide && elapsed < glide.steps) {
        // Round the accumulated distance, so even a fractional step lands exactly on the note.
        // Apply just the difference to keep any vibrato already sounding.
        const position = (step: number): number =>
          Math.round(distance * Math.min(1, step / glide.steps));

        state.pitch = wrap(state.pitch + position(elapsed + 1) - position(elapsed));
      } else if (slide !== undefined) {
        slideTowardNote(atOctave(slide, state.octave));
      } else if (!vibrato) {
        state.pitch = state.note;
      }

      if (!vibrato) {
        return;
      }

      if (glide || slide !== undefined) {
        state.vibrato.follow(state.pitch, vibrato);
      } else {
        state.vibrato.swingAround(state.note, vibrato);
      }

      if (state.vibrato.step(vibrato)) {
        state.pitch = state.vibrato.pitch;
      }
    },
  };

  return state;

  /** Plays the instructions of a part: one `yield` a step. */
  function* perform(instructions: Iterable<Instruction>): Generator<undefined, void> {
    for (const instruction of instructions) {
      begin(instruction);

      for (state.stepsLeft = instruction.steps; state.stepsLeft > 0; state.stepsLeft--) {
        if (state.stepsLeft === 1 && instruction.steps > 1 && !instruction.tied) {
          state.struck = false;
        }

        state.modulate(instruction);
        yield;
      }
    }
  }

  function begin({ sounds, tied, glide, cents, settle, vibrato }: Instruction): void {
    // When the wave continues it already carries its own offset from the note.
    const from = vibrato ? state.note : state.pitch;
    const target = settle ?? sounds;

    if (sounds === 'rest') {
      state.note = 0;
      state.struck = false;
    } else if (typeof target !== 'string') {
      state.octave = target.octave;
      state.note = tuned(target.pitch, target.octave, cents);

      if (sounds !== 'hold') {
        state.struck = true;
      }
    }

    if (glide) {
      distance = state.note - from + glide.wraps * PITCH_RANGE;
    } else if (!state.tied) {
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
  return Array.from({ length: CHANNELS }, (_, index) => channel(track?.parts[index]));
}

/** Advance both channels and report when the last part ends. */
export function stepChannels(channels: readonly Channel[]): 'ended' | 'continues' {
  const played = channels.some(({ playing }) => playing);

  for (const channel of channels) {
    channel.step();
  }

  return played && !channels.some(({ playing }) => playing) ? 'ended' : 'continues';
}

export function quietChannels(channels: readonly Channel[]): void {
  for (const channel of channels) {
    channel.quiet();
  }
}
