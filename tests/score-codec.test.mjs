import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseCue, parseInstruments } from '../tools/build/score-codec.mjs';

const library = parseInstruments(
  'patches',
  'patch award-slide\nglide=0.1833990374732885Hz transpose=1',
);
const file = 'extra-life.score';
const example = readFileSync(new URL('../assets/music/extra-life.score', import.meta.url), 'utf8');

test('extra life resolves a shared patch phrase, pitched parts and the silent track', () => {
  const { definition } = parseCue(file, example, library);

  assert.deepEqual(definition.patterns, [
    [{ kind: 'instrument', instrument: 'award-slide' }],
    [{ kind: 'note', spelling: 'C', octave: 4, steps: 72, legato: false }],
    [{ kind: 'note', spelling: 'G', octave: 2, steps: 72, legato: false }],
  ]);
  assert.deepEqual(
    definition.tracks.map((commands) => commands.map((cmd) => cmd.pattern ?? cmd.kind)),
    [[0, 1, 'stop'], [0, 2, 'stop'], ['stop']],
  );
});

test('a cue may write one voice or two: the others are silent', () => {
  const one = 'cue thud\nphrase thud\n  C2/3 G1/9\ntrack thud\n  thud\n  stop\n';
  const { definition } = parseCue('thud.score', one, library);

  assert.deepEqual(
    definition.tracks.map((commands) => commands.map((cmd) => cmd.pattern ?? cmd.kind)),
    [[0, 'stop'], ['stop'], ['stop']],
  );
  assert.throws(
    () => parseCue('thud.score', 'cue thud\nphrase thud\n  C2/3 G1/9\n', library),
    /expected one to three tracks/,
  );
});

test('a cue with notes only on its second track is refused: the speaker never plays that track', () => {
  const cue = (first, second, third) =>
    `cue thud\nphrase thud\n  C2/3 G1/9\nphrase wait\n  sustain/12\ntrack low\n  ${first}\n  stop\ntrack middle\n  ${second}\n  stop\ntrack high\n  ${third}\n  stop\n`;

  assert.throws(
    () => parseCue('thud.score', cue('wait', 'thud', 'wait'), library),
    /thud\.score: only the second track has notes/,
  );

  for (const heard of [cue('thud', 'thud', 'wait'), cue('wait', 'thud', 'thud')]) {
    assert.doesNotThrow(() => parseCue('thud.score', heard, library));
  }
});

test('a cue says after how many steps the game enters it, before its phrases', () => {
  assert.equal(parseCue(file, example, library).enterAfterSteps, 0);
  assert.equal(
    parseCue(file, example.replace('cue extra-life', 'cue extra-life\nenter after 40'), library)
      .enterAfterSteps,
    40,
  );
  assert.throws(
    () => parseCue(file, example.replace('cue extra-life', 'cue extra-life\nenter 40'), library),
    /extra-life.score:2:.*enter after/,
  );
  assert.throws(
    () => parseCue(file, `${example}\nenter after 3`, library),
    /extra-life.score:\d+:.*enter after/,
  );
});

test('score errors identify the file, line and offending duration, instrument, label or phrase', () => {
  for (const [from, to, message] of [
    ['C4/72', 'C4/0', 'expected integer'],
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
    .replace('C4/72', 'G#4/1~ sustain/4');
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

test('patch settings use signed octaves, absolute Hz per step and an explicit gate', () => {
  const patches = parseInstruments(
    'patches',
    'patch straight\npatch bend\n  gate=open transpose=-2 glide=0.5Hz vibrato=1.25Hz/4steps/stepped',
  );

  assert.deepEqual(patches.get('straight'), {
    transpose: 0,
    gateOpen: false,
    glideHz: null,
    vibrato: null,
  });
  assert.deepEqual(patches.get('bend'), {
    transpose: -2,
    gateOpen: true,
    glideHz: 0.5,
    vibrato: { stepHz: 1.25, halfCycleSteps: 4, stepped: true },
  });
});

test('malformed patch declarations and settings identify the original line', () => {
  for (const text of [
    'patch 128 broken',
    'patch award-slide',
    'unknown=17',
    'transpose=1.5',
    'glide=1/2',
    'vibrato=on/2',
    'gate=256',
    'gate=open gate=closed',
    'volume=1',
    'glide=InfinityHz',
    'vibrato=1Hz/0steps',
    'vibrato=1Hz/2steps/unknown',
  ]) {
    assert.throws(
      () => parseInstruments('instruments.patches', `patch award-slide\n; comment\n${text}`),
      /instruments\.patches:3:/,
    );
  }
});

test('patch glide and vibrato may be written in whole frequency units', () => {
  const patches = parseInstruments('patches', 'patch bend\n  glide=4units vibrato=30units/4steps');

  assert.equal(patches.get('bend').glideHz, 0.24453204996438466);
  assert.equal(patches.get('bend').vibrato.stepHz, 1.833990374732885);
});
