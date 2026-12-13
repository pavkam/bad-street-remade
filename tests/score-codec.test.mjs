import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseCue, parseInstruments } from '../tools/score-codec.mjs';

const library = parseInstruments('patches', 'patch 3 award-slide\nglide=3 transpose=1');
const file = 'extra-life.score';
const example = readFileSync(
  new URL('../assets/music/04-extra-life.score', import.meta.url),
  'utf8',
);

test('extra life resolves a shared patch phrase, pitched parts and the silent track', () => {
  const { definition } = parseCue(file, example, library);

  assert.deepEqual(definition.patterns, [
    [{ kind: 'instrument', instrument: 3 }],
    [{ kind: 'note', spelling: 'C', octave: 4, steps: 72, legato: false }],
    [{ kind: 'note', spelling: 'G', octave: 2, steps: 72, legato: false }],
  ]);
  assert.deepEqual(
    definition.tracks.map((commands) => commands.map((cmd) => cmd.pattern ?? cmd.kind)),
    [[0, 1, 'stop'], [0, 2, 'stop'], ['stop']],
  );
});

test('score errors identify the file, line and offending duration, instrument, label or phrase', () => {
  for (const [from, to, message] of [
    ['C4/72', 'C4/255', 'unsupported duration'],
    ['C4/72', 'B#2/3', 'unknown pitch'],
    ['@award-slide', '@missing', 'unknown instrument'],
    ['bell upper-chime', 'bell missing', 'unknown phrase'],
    ['bell upper-chime\n  stop', ':again\n  bell\n  loop again', 'zero-duration'],
    ['bell upper-chime\n  stop', 'bell upper-chime\n  loop absent', 'unknown backward label'],
    ['bell upper-chime', ':again\n  upper-chime\n  repeat 256 again', 'expected integer'],
  ]) {
    const input = example.replace(from, to);
    const line =
      input.split('\n').findIndex((row) => row.trim() === to.split('\n').at(-1).trim()) + 1;

    assert.throws(() => parseCue(file, input, library), new RegExp(`${file}:${line}:.*${message}`));
  }
});

test('a timed loop and a bounded repeat compile to their own track labels', () => {
  const input = example
    .replace(
      'bell upper-chime\n  stop',
      'bell\n  :cycle\n  :refrain\n  upper-chime\n  repeat 2 refrain\n  loop cycle',
    )
    .replace('C4/72', 'G#4/1~ hold/4');
  const { definition } = parseCue(file, input, library);

  assert.deepEqual(definition.tracks[0], [
    { kind: 'playPattern', pattern: 0 },
    { kind: 'playPattern', pattern: 1 },
    { kind: 'repeat', cursor: 1, count: 2 },
    { kind: 'jump', cursor: 1 },
  ]);
  assert.deepEqual(definition.patterns[1], [
    { kind: 'note', spelling: 'G#', octave: 4, steps: 1, legato: true },
    { kind: 'note', spelling: 'hold', octave: 4, steps: 4, legato: false },
  ]);
});

test('malformed patch declarations and settings identify the original line', () => {
  for (const text of [
    'patch 128 broken',
    'patch 3 award-slide',
    'unknown=17',
    'transpose=-129',
    'glide=1/2',
    'vibrato=on/2',
    'gate=256',
    'volume=1 volume=2',
  ]) {
    assert.throws(
      () => parseInstruments('instruments.patches', `patch 3 award-slide\n; comment\n${text}`),
      /instruments\.patches:3:/,
    );
  }
});
