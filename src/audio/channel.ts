import { ok } from '../utils.js';
import type { Instruction, Part } from './index.js';
import { validateInstruction } from './instruction.js';
import { atOctave, PITCH_RANGE, tuned, wrap } from './pitch.js';
import { type Vibrato, vibrato } from './vibrato.js';

/** Playback state for one part, including its position in the score and its current pitch. */
export interface Channel {
  /** The latest pitch and attack offered to the mixer. The mixer can consume the attack. */
  readonly heard: { pitch: number; struck: boolean };
  /** True until the part runs out of instructions. */
  readonly playing: boolean;
  /** The wave shared by successive notes in this part. */
  readonly vibrato: Vibrato;
  /** Octave used to scale pitch changes. */
  octave: number;
  /** Target pitch in the synthesizer's units. */
  note: number;
  /** Current pitch after applying the glide and vibrato. */
  pitch: number;
  /** Whether the note is still sounding before release. */
  struck: boolean;
  /** Whether the instruction carries its pitch into the next one. */
  tied: boolean;
  /** Steps left in the current instruction, including the current step. */
  stepsLeft: number;
  /**
   * How many new notes this part has struck. A hold, a glide and a note tied to the one before
   * carry the sound on and do not count.
   */
  attacks: number;
  /** Advance the part by one musical step and publish its pitch to the mixer. */
  step(): void;
  /** Apply one step of pitch movement for the current instruction. */
  modulate(instruction: Instruction): void;
}

function isIterable(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    Symbol.iterator in value &&
    typeof value[Symbol.iterator] === 'function'
  );
}

/** Start a fresh performance of a part. The first call to `step()` plays its first instruction. */
export function channel(part: Part): Channel {
  if (typeof part !== 'function') {
    throw new TypeError('A channel needs a part function');
  }

  const instructions = part();

  if (!isIterable(instructions)) {
    throw new TypeError('A part must return an iterable of instructions');
  }

  let current: Instruction | undefined;
  let distance = 0;
  const performance = perform(instructions);
  let playing = true;
  const state: Channel = {
    heard: { pitch: 0, struck: false },
    vibrato: vibrato(),
    octave: 0,
    note: 0,
    pitch: 0,
    struck: false,
    tied: false,
    stepsLeft: 0,
    attacks: 0,

    get playing(): boolean {
      return playing;
    },

    step(): void {
      if (!playing) {
        return;
      }

      if (performance.next().done === true) {
        playing = false;

        return;
      }

      ok(
        state.pitch >= 0 && state.pitch < PITCH_RANGE,
        'A channel must publish a pitch within the synthesizer range',
      );
      state.heard.pitch = state.pitch;
      state.heard.struck = state.struck;
    },

    /** Moves the pitch one step, as the instruction has it. */
    modulate(instruction: Instruction): void {
      // The part's own instruction was checked when it began.
      if (current === undefined || instruction !== current) {
        validateInstruction(instruction);
      }

      const { slide, vibrato, glide, steps } = instruction;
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

      if (vibrato === undefined) {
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
      validateInstruction(instruction);

      current = instruction;
      begin(instruction);

      for (state.stepsLeft = instruction.steps; state.stepsLeft > 0; state.stepsLeft--) {
        if (state.stepsLeft === 1 && instruction.steps > 1 && !instruction.tied) {
          state.struck = false;
        }

        ok(
          state.stepsLeft <= instruction.steps,
          'The countdown cannot exceed the instruction duration',
        );
        state.modulate(instruction);
        yield;
      }

      current = undefined;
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
      ok(Number.isSafeInteger(distance), 'A glide must cover a whole number of pitch units');
    } else if (!state.tied) {
      state.pitch = state.note;
    }

    if (typeof sounds !== 'string' && !glide && !state.tied) {
      state.attacks++;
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
