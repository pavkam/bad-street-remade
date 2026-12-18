import assert from 'node:assert/strict';
import { channel } from '../../../dist/audio/channel.js';
import { parseNote, tuned } from '../../../dist/audio/pitch.js';

// The score named a target even when the next beat cut the slide short. Recover those
// spellings from the measured endpoints. The comparison below checks the entire path,
// including the original instrument speed, so a change of endpoint cannot pass silently.
const TARGETS = new Map([
  [17440, 'G6'],
  [8224, 'G4'],
  [5680, 'F1'],
  [5408, 'F1'],
  [16544, 'G6'],
  [2120, 'A2'],
  [1610, 'A3'],
  [9680, 'G5'],
  [20480, 'G12'],
  [9152, 'G4'],
  [7312, 'G4'],
  [4768, 'D1'],
  [4496, 'D1'],
  [2644, 'G3'],
  [25248, 'A#6'],
  [20256, 'A#5'],
  [15264, 'hold'],
  [24992, 'G2'],
  [2800, 'G4'],
  [1840, 'B3'],
  [2608, 'B3'],
  [8144, 'C5'],
  [11968, 'G5'],
  [3664, 'G3'],
  [9088, 'D5'],
]);

export function writtenSound({ sounds, glide, cents }) {
  if (!glide) {
    return sounds;
  }

  const target = TARGETS.get(tuned(sounds.pitch, sounds.octave, cents));

  if (!target || target === 'hold') {
    return target ?? sounds;
  }

  return parseNote(target);
}

// The one-step pickups in both jump voices and the rest before the held strike
// carried a tie in the score. A one-step beat has no release to suppress.
export function scoredBeat(beat, phrase, instrument) {
  return {
    sounds: writtenSound(beat),
    steps: beat.steps,
    tied: beat.tied || (beat.steps === 1 && [44, 46, 65].includes(phrase)),
    cents: 0,
    slide: instrument.slide,
    vibrato: beat.vibrato,
  };
}

export function compareScore(current, scored, where) {
  const actual = channel(() => current);
  const original = channel(() => scored);

  for (let step = 1; actual.playing || original.playing; step++) {
    actual.step();
    original.step();
    assert.deepEqual(actual.heard, original.heard, `${where}, step ${step}`);
  }
}
