import assert from 'node:assert/strict';
import test from 'node:test';
import { glideTo, hold, play, rest } from '../dist/audio/index.js';
import { renderScore, tonesOf } from '../dist/audio/performance.js';
import { effect, renderEffect } from '../dist/sounds/effects/index.js';
import * as pitched from './adapters/pitched-scores.mjs';
import { retired } from './audio-cues/retired-cues/index.mjs';

// The performer is checked on every pitched score, including the retired ones.
const sounds = { ...retired, ...pitched };
const { heldStrike, knockback, thugMiddleStrike, thugOuterStrike } = sounds;
const RATE = 48000;

const note = { note: 'G4', ms: 56 };
const voice = { wave: 'square', notes: [note] };
const score = { parts: [voice] };

test('a JSON part plays an introduction once and loops independently on every start', () => {
  const cue = effect({
    ...score,
    parts: [
      {
        wave: 'triangle',
        notes: [
          { note: 'rest', ms: 28 },
          { ...note, times: 2 },
        ],
        loop: [
          { glideTo: 'A4', ms: 250, cents: -5, overMs: 175 },
          { note: 'hold', ms: 56, on: 'G4' },
        ],
      },
    ],
  });
  const a = cue.parts[0]();
  const b = cue.parts[0]();
  const loop = [glideTo('A4', 250, { cents: -5, overMs: 175 }), hold(56, { on: 'G4' })];

  assert.deepEqual(cue.voicing, { waves: ['triangle'] });
  assert.deepEqual(
    Array.from({ length: 7 }, () => a.next().value),
    [rest(28), play('G4', 56), play('G4', 56), ...loop, ...loop],
  );
  assert.deepEqual(b.next().value, rest(28));
});

test('bad effect data fails before a fight, including notes in the loop', () => {
  for (const invalid of [
    { wave: 'brass' },
    { decayMs: -10 },
    { decayMs: 1.5 },
    { decayMs: null },
    { decayMs: '50' },
    { loop: [] },
    { loop: [{ ...note, note: 'H3' }] },
    { notes: [{ ...note, times: 0 }] },
    { notes: [{ ...note, glideTo: 'A4' }] },
    { notes: [{ ...note, note: 'rest', legato: true }] },
    { notes: [{ ...note, vibrato: 'missing' }] },
    { notes: [{ ...note, vibrato: 'constructor' }] },
    { notes: [{ ...note, legatto: true }] },
    { notes: [{ ...note, ms: -50 }] },
    { notes: [{ ...note, on: 'A4' }] },
  ]) {
    assert.throws(() => effect({ ...score, parts: [{ ...voice, ...invalid }] }), /./);
  }

  assert.throws(() => effect({ ...score, bendMs: 16 }), /Unexpected score field/);

  for (const sustainMs of [null, '70', -1, 0.5]) {
    assert.throws(() => effect({ ...score, sustainMs }), /sustain/);
  }

  for (const gainDb of [null, '3', NaN, 13, -13]) {
    assert.throws(() => effect({ ...score, gainDb }), /gainDb|decibels/);
  }

  for (const portamentoMs of [null, '35', -1, 56, NaN]) {
    assert.throws(() => effect({ ...score, portamentoMs }), /portamento/);
  }
});

/** The mix of a score at every tick, one pitch for each part. */
const perform = (cue) => tonesOf(cue, cue.voicing);

test('every finite effect is performed to its end, and one that repeats for ever is refused', () => {
  for (const [name, cue] of Object.entries(sounds)) {
    if (cue === heldStrike) {
      assert.throws(() => perform(cue), /a score that ends/, name);
    } else {
      const ticks = perform(cue);

      assert.ok(ticks.length > 1 && ticks.length < 100, name);
      assert.ok(ticks[0].some(Boolean), `${name} sounds at once`);
      assert.ok(ticks.at(-1).some(Boolean), `${name} has no silence after it`);
      assert.ok(ticks.every((tones) => tones.length === cue.parts.length));
    }
  }
});

test('each knife stroke opens sharply and answers with a longer, falling whistle', () => {
  for (const [cue, attack, answer] of [
    [thugMiddleStrike, 1, 3],
    [thugOuterStrike, 2, 5],
  ]) {
    const ticks = perform(cue);

    assert.equal(ticks.length, attack + answer);

    for (const hz of ticks.slice(0, attack)) {
      assert.ok(Math.max(...hz) > 900);
      assert.equal(hz[3], 0);
    }

    const whistle = ticks.slice(attack).map((hz) => {
      assert.deepEqual(hz.slice(0, 3), [0, 0, 0]);

      return hz[3];
    });

    assert.ok(whistle[0] < 600);
    assert.ok(whistle.every((hz, index) => hz > 0 && !(hz >= whistle[index - 1])));
    assert.ok(whistle.at(-1) < whistle[0] / 2);
  }
});

test('a rest, a late entrance and a sustained part survive a shorter fade', () => {
  const [first, gap, entrance, ...others] = perform(
    effect({
      ...score,
      parts: [
        { ...voice, decayMs: 40, notes: [{ ...note, ms: 500 }] },
        {
          ...voice,
          decayMs: 60,
          notes: [
            { note: 'rest', ms: 111 },
            { ...note, ms: 500 },
          ],
        },
      ],
    }),
  );

  assert.ok(first[0] > 0 && first[1] === 0);
  assert.deepEqual(gap, [0, 0], 'the first has faded and the second is still to come');
  assert.ok(entrance[0] === 0 && entrance[1] > 0);
  assert.equal(others.length, 1, 'over once the second has faded');
});

test('a fading hit ends at its last audible batch', () => {
  assert.equal(perform(thugMiddleStrike).length, 4);
  assert.equal(perform(thugOuterStrike).length, 7);
  assert.equal(perform(knockback).length, 4);
});

/** How often a stretch of samples crosses zero upwards in a second. */
function pitchOf(samples) {
  let crossings = 0;

  for (let index = 1; index < samples.length; index++) {
    crossings += samples[index - 1] < 0 && samples[index] >= 0 ? 1 : 0;
  }

  return (crossings * RATE) / samples.length;
}

const peakOf = (samples) => samples.reduce((most, value) => Math.max(most, Math.abs(value)), 0);
const render = (changes) => {
  const cue = effect({ ...score, ...changes });

  return renderScore(cue, cue.voicing, RATE);
};

test('a score becomes samples at the pitch written, starting and ending in silence', () => {
  const samples = render({ parts: [{ ...voice, notes: [{ note: 'A4', ms: 1000 }] }] });
  const [[hz]] = perform(effect({ parts: [{ ...voice, notes: [{ note: 'A4', ms: 1000 }] }] }));

  assert.ok(Math.abs(pitchOf(samples.subarray(4800, 43200)) - hz) < 2);
  assert.ok(Math.abs(samples[0]) < 0.001);
  assert.ok(Math.abs(samples.at(-1)) < 0.001);
  assert.deepEqual(samples, render({ parts: [{ ...voice, notes: [{ note: 'A4', ms: 1000 }] }] }));
});

test('a rendered part fades by its decay, and a level in decibels scales the whole cue', () => {
  const parts = [{ ...voice, decayMs: 400, notes: [{ note: 'A4', ms: 1000 }] }];
  const samples = render({ parts });
  const at = (ms) => peakOf(samples.subarray((ms * RATE) / 1000, ((ms + 10) * RATE) / 1000));

  assert.ok(Math.abs(at(200) / at(20) - 0.52) < 0.05, 'halfway down at half the decay');
  assert.ok(at(420) < 0.01, 'silent after it');
  assert.ok(Math.abs(peakOf(render({ parts, gainDb: 6.0206 })) / peakOf(samples) - 2) < 1e-3);
});

test('the parts of a chord share the level, and high notes add no false tones', () => {
  const one = peakOf(render({ parts: [voice] }));
  const three = peakOf(render({ parts: [voice, voice, voice] }));

  assert.ok(Math.abs(three / one - 1) < 0.01);

  // The partials of a square wave over half the sample rate would fold back as tones between its own.
  const samples = render({ parts: [{ ...voice, notes: [{ note: 'G13', ms: 1000 }] }] });
  const [[hz]] = perform(effect({ parts: [{ ...voice, notes: [{ note: 'G13', ms: 1000 }] }] }));
  const power = (tone) => {
    let [re, im] = [0, 0];

    for (let index = 4800; index < 43200; index++) {
      const window = 0.5 - 0.5 * Math.cos((2 * Math.PI * (index - 4800)) / 38400);

      re += window * samples[index] * Math.cos((2 * Math.PI * tone * index) / RATE);
      im += window * samples[index] * Math.sin((2 * Math.PI * tone * index) / RATE);
    }

    return re * re + im * im;
  };

  const folded = RATE - hz * (2 * Math.ceil(RATE / hz / 4) + 1);

  assert.ok(power(Math.abs(folded)) < power(hz) * 1e-6);
});

test('a part may wait with a rest before its first note', () => {
  const samples = renderEffect(
    {
      parts: [
        {
          wave: 'square',
          notes: [
            { note: 'rest', ms: 111 },
            { note: 'C5', ms: 111 },
          ],
        },
      ],
    },
    8000,
  );

  assert.ok(samples.subarray(0, 600).every((value) => Math.abs(value) < 1e-6));
  assert.ok(samples.subarray(1000).some((value) => Math.abs(value) > 0.1));
});
