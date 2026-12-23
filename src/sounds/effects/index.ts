import {
  type Cue,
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
  type Voicing,
} from '../../audio/index.js';
import { type Patch, renderPatch } from '../../audio/percussion.js';
import { renderScore } from '../../audio/performance.js';
import { RECORDING_RATE } from '../../audio/recording.js';
import { validateVoicing } from '../../audio/validation.js';
import { validateArray, validateObject } from '../../utils.js';

interface Beat {
  readonly note?: string;
  readonly glideTo?: string;
  readonly ms: number;
  readonly on?: string;
  readonly overMs?: number;
  readonly wraps?: number;
  readonly cents?: number;
  readonly legato?: boolean;
}

interface Voice {
  readonly wave: string;
  readonly decayMs?: number;
  readonly notes: readonly Beat[];
}

export interface Score {
  /** Keep a moving attack at full volume for this long before its decay. */
  readonly sustainMs?: number;
  /** Level of the whole effect against the others, in decibels (zero when omitted). */
  readonly gainDb?: number;
  readonly parts: readonly Voice[];
}

/** A pitched score, read: its parts and the instruments that play them. */
export interface Effect extends Track {
  readonly voicing: Voicing;
}

function checkFields(value: object, allowed: readonly string[]): void {
  validateObject(value, 'score');

  for (const field of Object.keys(value)) {
    if (!allowed.includes(field)) {
      throw new TypeError(`Unexpected score field ${field}`);
    }
  }
}

const NOTE_FIELDS = ['ms', 'legato', 'cents'];

// JSON strings pass through the same note parser and duration checks as handwritten parts.
function instruction(beat: Beat): Instruction {
  const { note, glideTo: target, ms, on, ...options } = beat;

  if (note === 'rest') {
    checkFields(beat, ['note', 'ms']);

    return rest(ms);
  }

  if (target !== undefined) {
    checkFields(beat, [...NOTE_FIELDS, 'glideTo', 'overMs', 'wraps']);

    return glideTo(target as Note, ms, options);
  }

  if (note === 'hold') {
    checkFields(beat, [...NOTE_FIELDS, 'note', 'on']);

    return hold(ms, { ...options, ...(on !== undefined && { on: on as Note }) });
  }

  checkFields(beat, [...NOTE_FIELDS, 'note']);

  return play(note as Note, ms, options);
}

/** Read the notes of a part once, for every performance of it. */
function part(voice: Voice): Part {
  checkFields(voice, ['wave', 'decayMs', 'notes']);
  validateArray(voice.notes, 'notes');
  const notes = voice.notes.map(instruction);

  return () => notes;
}

/** Read a pitched score. All its notes, waveforms and times are checked. */
export function effect(score: Score): Effect {
  checkFields(score, ['parts', 'sustainMs', 'gainDb']);
  validateArray(score.parts, 'parts');
  const parts = score.parts.map(part);
  const waves = score.parts.map(({ wave }) => wave) as Voicing['waves'];
  const decayMs = score.parts.map(({ decayMs = 0 }) => decayMs);
  const voicing = {
    waves,
    ...(score.sustainMs !== undefined && { sustainMs: score.sustainMs }),
    ...(score.gainDb !== undefined && { gainDb: score.gainDb }),
    ...(decayMs.some((time) => time !== 0) && { decayMs }),
  };

  validateVoicing(voicing, parts.length);

  return { ...track(parts), voicing };
}

/** The samples of a cue, worked out from its score: a pitched one, or the layers of a percussive one. */
export function renderEffect(
  score: Score | Patch,
  rate = RECORDING_RATE,
): Float32Array<ArrayBuffer> {
  if ('layers' in score) {
    return renderPatch(score, rate);
  }

  const { voicing, ...track } = effect(score);

  return renderScore(track, voicing, rate);
}

/** A cue without a recording: its samples are worked out when it first plays. */
export function renderedCue(name: string, score: Score | Patch, mixing: Mixing): Cue {
  return { name, ...mixing, samples: () => renderEffect(score) };
}
