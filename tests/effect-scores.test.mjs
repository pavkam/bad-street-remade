import assert from 'node:assert/strict';
import test from 'node:test';
import { glideTo, hold, NO_OUTPUT, play, rest } from '../dist/audio/index.js';
import { synthesizer } from '../dist/audio/synthesizer.js';
import { effect } from '../dist/sounds/effects/index.js';
import * as shippedSounds from '../dist/sounds/index.js';
import { retired } from './audio-cues/retired-cues/index.mjs';

// The sequencer is checked on every pitched score, including the retired ones.
const sounds = Object.fromEntries(
  Object.entries({ ...shippedSounds, ...retired }).filter(([, sound]) => !sound.patch),
);

const {
  heldStrike,
  heldStrikeFinale,
  jump,
  knockback,
  punch,
  streetTheme,
  thugMiddleStrike,
  thugOuterStrike,
} = sounds;

const note = { note: 'G4', ms: 56 };
const voice = { wave: 'square', notes: [note] };
const score = { bendMs: 16, parts: [voice] };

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

  assert.deepEqual(cue.voicing, { waves: ['triangle'], bendMs: 16 });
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

  assert.throws(() => effect({ ...score, bendMs: 1000 }), /bend/);
  assert.throws(() => effect({ ...score, bendMs: -1 }), /bend/);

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

function listen() {
  const heard = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (hz, voicing) => heard.push({ hz, voicing }),
    silence: () => heard.push(null),
  });

  audio.enqueue(streetTheme);
  audio.playMusic();

  for (let tick = 0; tick < 35; tick++) {
    audio.tick();
  }

  const position = () => audio.music.map(({ pitch, stepsLeft }) => [pitch, stepsLeft]);

  return { audio, heard, position };
}

test('the same voices take the jump, grip and throw, then resume the suspended music', () => {
  const { audio, heard, position } = listen();
  const before = position();

  assert.equal(heard.at(-1).voicing, undefined);

  for (const [rank, cue] of [jump, heldStrike, heldStrikeFinale].entries()) {
    audio.play(cue, rank, 'fight');
    audio.tick();
    assert.equal(heard.at(-1).voicing, cue.voicing);
    assert.equal(heard.at(-1).hz.length, cue.parts.length);
    assert.deepEqual(position(), before);
  }

  // The longest fade ends at 440 ms. All eight audible batches belong to
  // the throw. The next output must be the next full chord of the theme.
  for (let tick = 1; tick < 8; tick++) {
    audio.tick();
    assert.equal(heard.at(-1).voicing, heldStrikeFinale.voicing);
    assert.deepEqual(position(), before);
  }

  audio.tick();
  assert.equal(audio.playing, streetTheme);
  const continuous = listen();

  continuous.audio.tick();
  assert.deepEqual(position(), continuous.position());
  assert.deepEqual(heard.at(-1), continuous.heard.at(-1));
});

test('every finite effect hands its last sounding chord directly to the saved phrase', () => {
  const continuous = listen();

  continuous.audio.tick();
  const next = continuous.heard.at(-1);

  assert.ok(next?.hz.some(Boolean));

  for (const [name, cue] of Object.entries(sounds)) {
    if (!cue.score || cue.score.parts.some((part) => part.loop)) {
      continue;
    }

    const { audio, heard } = listen();

    audio.play(cue, 1, name);

    for (let tick = 0; tick < 100 && audio.playing === cue; tick++) {
      audio.tick();
    }

    assert.equal(audio.playing, streetTheme, name);
    assert.equal(heard.at(-2)?.voicing, cue.voicing, `${name} ends with a sounding part`);
    assert.deepEqual(heard.at(-1), next, `${name} resumes the next full chord`);
  }
});

test('each knife stroke opens sharply and answers with a longer, falling whistle', () => {
  for (const [cue, attack, answer] of [
    [thugMiddleStrike, 1, 3],
    [thugOuterStrike, 2, 5],
  ]) {
    const { audio, heard } = listen();
    const whistle = [];

    audio.play(cue, 1, 'knife');

    for (let tick = 0; tick < attack; tick++) {
      audio.tick();
      const { hz } = heard.at(-1);

      assert.ok(Math.max(...hz) > 900);
      assert.equal(hz[3], 0);
    }

    for (let tick = 0; tick < answer; tick++) {
      audio.tick();
      const { hz } = heard.at(-1);

      assert.deepEqual(hz.slice(0, 3), [0, 0, 0]);
      assert.ok(hz[3] > 0 && hz[3] < (whistle.at(-1) ?? 600));
      whistle.push(hz[3]);
    }

    assert.ok(whistle.at(-1) < whistle[0] / 2);
    audio.tick();
    assert.equal(audio.playing, streetTheme);
  }
});

test('a rest, a late entrance and a sustained part survive a shorter fade', () => {
  const cue = effect({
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
  });
  const requests = [];
  const audio = synthesizer({
    ...NO_OUTPUT,
    playTones: (hz) => requests.push(hz),
    silence: () => requests.push([]),
  });

  audio.play(cue, 1, 'staggered voices');
  audio.tick();
  audio.tick();
  audio.tick();
  assert.equal(requests[0][1], 0);
  assert.deepEqual(requests[1], [], 'no output for the gap when there is no music');
  assert.equal(requests[2][0], 0);
  assert.ok(requests[2][1] > 0);
  audio.tick();
  assert.equal(audio.playing, cue);
  audio.tick();
  assert.equal(audio.playing, undefined);

  // With music, the gap plays one chord. The second voice still gets its entrance.
  const music = listen();

  music.audio.play(cue, 1, 'staggered voices');
  music.audio.tick();
  assert.equal(music.heard.at(-1).voicing, cue.voicing);
  music.audio.tick();
  assert.equal(music.heard.at(-1).voicing, undefined);
  assert.ok(music.heard.at(-1).hz.some(Boolean));
  music.audio.tick();
  assert.equal(music.heard.at(-1).voicing, cue.voicing);
  assert.ok(music.heard.at(-1).hz[1] > 0);

  audio.play(heldStrike, 1, 'continuous grip');

  for (let tick = 0; tick < 100; tick++) {
    audio.tick();
  }

  assert.equal(audio.playing, heldStrike);
});

test('a fading hit releases priority by its last audible batch, even with music muted', () => {
  const { audio, heard, position } = listen();

  audio.toggleMusic();
  const before = position();

  for (const [cue, ticks] of [
    [thugMiddleStrike, 4],
    [thugOuterStrike, 7],
    [knockback, 4],
  ]) {
    audio.play(cue, 3, 'take over');
    audio.tick();
    audio.play(punch, 0, 'too early');
    assert.equal(audio.playing, cue);

    for (let tick = 1; tick < ticks; tick++) {
      audio.tick();
      assert.equal(heard.at(-1).voicing, cue.voicing);
    }
  }

  audio.play(punch, 0, 'the last hit has faded');
  audio.tick();
  assert.equal(heard.at(-1).voicing, punch.voicing);
  audio.tick();
  audio.tick();
  assert.equal(audio.playing, streetTheme);
  assert.equal(heard.at(-1), null);
  assert.deepEqual(position(), before);
  audio.toggleMusic();
  audio.tick();
  assert.equal(heard.at(-1).voicing, undefined);
  assert.notDeepEqual(position(), before);
});
