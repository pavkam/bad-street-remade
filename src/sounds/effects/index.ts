import {
  glideTo,
  hold,
  type Instruction,
  type Mixing,
  type Note,
  type Part,
  play,
  rest,
  type Track,
  track,
  type VibratoOptions,
  type Voicing,
} from '../../audio/index.js';
import { type Patch, patchMs, validatePatch } from '../../audio/percussion.js';
import { HERTZ_PER_UNIT } from '../../audio/pitch.js';
import { validateArray, validateInteger, validateNumber, validateObject } from '../../utils.js';
import presets from './vibrato.json' with { type: 'json' };

interface Beat {
  readonly note?: string;
  readonly glideTo?: string;
  readonly ms: number;
  readonly times?: number;
  readonly on?: string;
  readonly overMs?: number;
  readonly wraps?: number;
  readonly cents?: number;
  readonly legato?: boolean;
  readonly vibrato?: string;
}

interface Voice {
  readonly wave: string;
  readonly decayMs?: number;
  readonly notes: readonly Beat[];
  readonly loop?: readonly Beat[];
}

export interface Score {
  readonly bendMs: number;
  /** Duration of the glide between successive pitches within the effect. */
  readonly portamentoMs?: number;
  /** Keep a moving attack at full volume for this long before its decay. */
  readonly sustainMs?: number;
  /** Level of the whole effect against the others, in decibels (zero when omitted). */
  readonly gainDb?: number;
  readonly parts: readonly Voice[];
}

/** Keep the source available to sound editors. Only the track reaches playback. */
export interface Effect extends Track {
  readonly score: Score;
}

interface VibratoPreset {
  readonly stepHz: number;
  readonly periodMs: number;
  readonly stepped?: boolean;
  readonly begins?: string;
  readonly pullHz?: number;
}

function pitchUnits(hz: number): number {
  validateNumber(hz, 'vibrato frequency');

  if (hz < 0) {
    throw new RangeError('Vibrato frequencies cannot be negative');
  }

  return Math.round(hz / HERTZ_PER_UNIT);
}

function vibrato(name: string): VibratoOptions {
  const library: Readonly<Record<string, VibratoPreset>> = presets;
  const preset = library[name];

  if (!Object.hasOwn(library, name) || !preset) {
    throw new RangeError(`Unknown vibrato ${name}`);
  }

  const { stepHz, pullHz, begins, ...settings } = preset;

  if (begins !== undefined && begins !== 'rising' && begins !== 'falling') {
    throw new RangeError(`Invalid direction for vibrato ${name}`);
  }

  return {
    ...settings,
    depth: pitchUnits(stepHz),
    ...(pullHz !== undefined && { pull: pitchUnits(pullHz) }),
    ...(begins && { begins }),
  };
}

function checkFields(value: object, allowed: readonly string[]): void {
  validateObject(value, 'score');

  for (const field of Object.keys(value)) {
    if (!allowed.includes(field)) {
      throw new TypeError(`Unexpected score field ${field}`);
    }
  }
}

const NOTE_FIELDS = ['ms', 'times', 'legato', 'cents', 'vibrato'];

// JSON strings pass through the same note parser and duration checks as handwritten parts.
function instruction(beat: Beat): Instruction {
  const { note, glideTo: target, ms, on, vibrato: preset, times = 1, ...options } = beat;

  validateInteger(times, 'times', 1);

  if (note === 'rest') {
    checkFields(beat, ['note', 'ms', 'times']);

    return rest(ms);
  }

  const settings = { ...options, ...(preset !== undefined && { vibrato: vibrato(preset) }) };

  if (target !== undefined) {
    checkFields(beat, [...NOTE_FIELDS, 'glideTo', 'overMs', 'wraps']);

    return glideTo(target as Note, ms, settings);
  }

  if (note === 'hold') {
    checkFields(beat, [...NOTE_FIELDS, 'note', 'on']);

    return hold(ms, { ...settings, ...(on !== undefined && { on: on as Note }) });
  }

  checkFields(beat, [...NOTE_FIELDS, 'note']);

  return play(note as Note, ms, settings);
}

/** Read the finite score once. Each performance has a fresh cursor, including independent loops. */
function part(voice: Voice): Part {
  checkFields(voice, ['wave', 'decayMs', 'notes', 'loop']);
  validateArray(voice.notes, 'notes');

  if (voice.loop !== undefined) {
    validateArray(voice.loop, 'loop');

    if (!voice.loop.length) {
      throw new RangeError('An effect loop needs at least one note');
    }
  }

  const read = (beat: Beat): { sound: Instruction; times: number } => ({
    sound: instruction(beat),
    times: beat.times ?? 1,
  });
  const opening = voice.notes.map(read);
  const loop = voice.loop?.map(read);

  return function* (): Iterable<Instruction> {
    let phrase = opening;

    for (;;) {
      for (const { sound, times } of phrase) {
        for (let count = 0; count < times; count++) {
          yield sound;
        }
      }

      if (!loop) {
        return;
      }

      phrase = loop;
    }
  };
}

/** A percussive sound, read from its layers. Its one silent part only says how long it rings. */
export interface Percussion extends Track {
  readonly patch: Patch;
  readonly score: Patch;
}

/*
 * How loud each cue sits in the mix (../README.md, "The mix"). Every cue asked for plays to its end. While one
 * sounds, the music and every cue of a lower priority are turned down by its `duckDb` decibels, and they
 * swell back after it. The music is priority 0.
 */

/** Long and tune-like cues: over the music, under the fighting. */
export const TUNE: Mixing = { priority: 1, duckDb: 8 };

/** Blows and other short sounds of the fight: on top. */
export const HIT: Mixing = { priority: 2, duckDb: 4.5 };

/** Check the layers and wrap them as a track, so it is requested and stopped like any sound. */
export function percussion(score: Patch, mixing: Partial<Mixing> = {}): Percussion {
  validatePatch(score);
  const duration = patchMs(score);
  const silent: Part = () => [rest(duration)];
  const patch = { ...score, ...mixing };

  validatePatch(patch);

  return { ...track([silent]), patch, score };
}

/** The track factory checks all waveform names and the entry bend before playback. */
export function effect(score: Score, mixing: Partial<Mixing> = {}): Effect {
  checkFields(score, ['parts', 'bendMs', 'portamentoMs', 'sustainMs', 'gainDb']);
  validateArray(score.parts, 'parts');
  const parts = score.parts.map(part);
  const waves = score.parts.map(({ wave }) => wave) as Voicing['waves'];
  const decayMs = score.parts.map(({ decayMs = 0 }) => decayMs);
  const voicing = {
    waves,
    bendMs: score.bendMs,
    ...(score.portamentoMs !== undefined && { portamentoMs: score.portamentoMs }),
    ...(score.sustainMs !== undefined && { sustainMs: score.sustainMs }),
    ...(score.gainDb !== undefined && { gainDb: score.gainDb }),
    ...(decayMs.some((time) => time !== 0) && { decayMs }),
    ...mixing,
  };

  return { ...track(parts, { voicing }), score };
}
